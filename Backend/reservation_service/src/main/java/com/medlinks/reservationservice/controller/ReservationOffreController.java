package com.medlinks.reservationservice.controller;

import com.medlinks.reservationservice.entity.ReservationOffre;
import com.medlinks.reservationservice.exception.ConflictException;
import com.medlinks.reservationservice.exception.NotFoundException;
import com.medlinks.reservationservice.repository.ReservationOffreRepository;
import com.medlinks.reservationservice.service.OffreClient;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@Tag(name = "Offres réservées", description = "Réservation d'une offre de fournisseur")
@RequestMapping("/api/reservations/offres")
public class ReservationOffreController {
    private final ReservationOffreRepository reservations;
    private final OffreClient offres;
    private final Clock horloge;

    public ReservationOffreController(ReservationOffreRepository reservations, OffreClient offres, Clock horloge) {
        this.reservations = reservations;
        this.offres = offres;
        this.horloge = horloge;
    }

    public record Demande(@NotNull Long offreId, @Min(1) int quantite) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Réserver une offre de fournisseur")
    public ReservationOffre reserver(@Valid @RequestBody Demande d, JwtAuthenticationToken moi) {
        String jeton = moi.getToken().getTokenValue();
        // la disponibilité diminue ici
        OffreClient.Offre offre = offres.reserver(d.offreId(), d.quantite(), jeton);

        ReservationOffre r = new ReservationOffre();
        r.setCompte(moi.getName());
        r.setOffreId(d.offreId());
        r.setMedicamentNom(offre.medicamentNom());
        r.setFournisseurNom(offre.fournisseurNom());
        r.setPrixUnitaire(offre.prixUnitaire());
        r.setQuantite(d.quantite());
        r.setDateCreation(LocalDateTime.now(horloge));
        try {
            return reservations.save(r);
        } catch (RuntimeException e) {
            offres.liberer(d.offreId(), d.quantite(), jeton);
            throw e;
        }
    }

    @GetMapping("/miennes")
    @Operation(summary = "Mes offres réservées, la plus récente en premier")
    public List<ReservationOffre> miennes(JwtAuthenticationToken moi) {
        return reservations.findByCompteOrderByDateCreationDesc(moi.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Annuler une offre réservée")
    public void annuler(@PathVariable Long id, JwtAuthenticationToken moi) {
        ReservationOffre r = reservations.findById(id)
                .filter(x -> x.getCompte().equals(moi.getName()))
                .orElseThrow(() -> new NotFoundException("Réservation introuvable"));
        if (r.isAnnulee())
            throw new ConflictException("Réservation déjà annulée");

        r.setAnnulee(true);
        r = reservations.save(r);
        try {
            offres.liberer(r.getOffreId(), r.getQuantite(), moi.getToken().getTokenValue());
        } catch (RuntimeException e) {
            r.setAnnulee(false);
            reservations.save(r);
            throw e;
        }
    }
}