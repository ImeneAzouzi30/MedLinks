package com.medlinks.reservationservice.controller;

import com.medlinks.reservationservice.client.OffreClient;
import com.medlinks.reservationservice.dto.OffreInfo;
import com.medlinks.reservationservice.dto.ReservationOffreAdminResponse;
import com.medlinks.reservationservice.dto.ReservationOffreRecueResponse;
import com.medlinks.reservationservice.entity.ReservationOffre;
import com.medlinks.reservationservice.producer.OffreReservationProducer;
import com.medlinks.reservationservice.exception.ConflictException;
import com.medlinks.reservationservice.exception.NotFoundException;
import com.medlinks.reservationservice.repository.ReservationOffreRepository;
import com.medlinks.reservationservice.service.AccesReservation;
import feign.FeignException;
import feign.codec.DecodeException;
import com.medlinks.reservationservice.exception.ServiceIndisponibleException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@RestController
@Tag(name = "Offres réservées", description = "Réservation d'une offre de fournisseur")
@RequestMapping("/api/reservations/offres")
public class ReservationOffreController {
    private final ReservationOffreRepository reservations;
    private final OffreClient offres;
    private final OffreReservationProducer producer;
    private final Clock horloge;
    private final AccesReservation acces;

    public ReservationOffreController(ReservationOffreRepository reservations, OffreClient offres,
                                      OffreReservationProducer producer, Clock horloge, AccesReservation acces) {
        this.reservations = reservations;
        this.offres = offres;
        this.producer = producer;
        this.horloge = horloge;
        this.acces = acces;
    }

    public record Demande(@NotNull Long offreId, @Min(1) int quantite) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Réserver une offre de fournisseur")
    public ReservationOffre reserver(@Valid @RequestBody Demande d, JwtAuthenticationToken moi) {
        // 1. synchrone : vérifier la disponibilité
        OffreInfo offre = consulter(d.offreId(), moi);
        if (d.quantite() > offre.quantiteDisponible())
            throw new ConflictException("Il ne reste que " + offre.quantiteDisponible() + " unité(s)");

        ReservationOffre r = new ReservationOffre();
        r.setCompte(moi.getName());
        r.setNomClient(nom(moi));
        r.setOffreId(d.offreId());
        r.setMedicamentNom(offre.medicamentNom());
        r.setFournisseurNom(offre.fournisseurNom());
        r.setPrixUnitaire(offre.prixUnitaire());
        r.setQuantite(d.quantite());
        r.setDateCreation(LocalDateTime.now(horloge));
        r.setReference(UUID.randomUUID().toString());
        r.setEnvoiEnAttente(true);
        r = reservations.save(r);

        // 2. asynchrone : l'approvisionnement diminue la quantité
        producer.publier(r);
        return r;
    }

    // erreurs de la communication distante : 404, 502, 503
    private OffreInfo consulter(Long offreId, JwtAuthenticationToken moi) {
        try {
            return offres.findById(offreId, porteur(moi));
        } catch (FeignException.NotFound e) {
            throw new NotFoundException("Offre introuvable");
        } catch (DecodeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Réponse illisible du service des offres", e);
        } catch (FeignException e) {
            throw new ServiceIndisponibleException("Le service des offres est indisponible, réessayez plus tard");
        }
    }

    private String porteur(JwtAuthenticationToken moi) { return "Bearer " + moi.getToken().getTokenValue(); }

    /** Prénom et nom écrits par Keycloak dans le jeton : le client ne peut pas les changer dans sa demande. */
    private String nom(JwtAuthenticationToken moi) {
        String nom = Stream.of("given_name", "family_name").map(moi.getToken()::getClaimAsString)
                .filter(Objects::nonNull).collect(Collectors.joining(" ")).trim();
        return nom.isEmpty() ? null : nom;
    }

    @GetMapping("/recues")
    @Operation(summary = "FOURNISSEUR : les réservations de mes offres",
            description = "Seulement celles du fournisseur connecté, la plus récente en premier.")
    @ApiResponse(responseCode = "200", description = "Liste, vide si aucune offre n'est réservée")
    @ApiResponse(responseCode = "401", description = "Pas de jeton, ou jeton expiré", content = @Content)
    @ApiResponse(responseCode = "403", description = "Le compte n'est pas un fournisseur", content = @Content)
    @ApiResponse(responseCode = "503", description = "Service des offres indisponible", content = @Content)
    public List<ReservationOffreRecueResponse> recues(JwtAuthenticationToken moi) {
        acces.fournisseur();
        List<Long> miennes = mesOffres(moi);
        if (miennes.isEmpty()) return List.of();
        return reservations.findByOffreIdInOrderByDateCreationDesc(miennes).stream()
                .map(ReservationOffreRecueResponse::de).toList();
    }

    // la liste vient de l'approvisionnement, jamais de la demande : un fournisseur ne peut pas lire les offres d'un autre
    private List<Long> mesOffres(JwtAuthenticationToken moi) {
        try {
            return offres.mesOffres(porteur(moi)).stream().map(OffreInfo::id).toList();
        } catch (FeignException.NotFound e) {
            return List.of(); // profil fournisseur pas encore créé
        } catch (FeignException e) {
            throw new ServiceIndisponibleException("Le service des offres est indisponible, réessayez plus tard");
        }
    }

    @GetMapping("/miennes")
    @Operation(summary = "Mes offres réservées, la plus récente en premier")
    public List<ReservationOffre> miennes(JwtAuthenticationToken moi) {
        return reservations.findByCompteOrderByDateCreationDesc(moi.getName());
    }

    @GetMapping("/admin")
    @Operation(summary = "Toutes les offres réservées (administrateur)")
    public List<ReservationOffreAdminResponse> toutesPourAdministrateur() {
        acces.administrateur();
        return reservations.findAllByOrderByDateCreationDesc().stream()
                .map(r -> new ReservationOffreAdminResponse(
                        r.getId(), r.getOffreId(), r.getMedicamentNom(), r.getFournisseurNom(),
                        r.getPrixUnitaire(), r.getQuantite(), r.isAnnulee(), r.isRefusee(), r.getDateCreation()))
                .toList();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Annuler une offre réservée")
    public void annuler(@PathVariable Long id, JwtAuthenticationToken moi) {
        ReservationOffre r = reservations.findById(id)
                .filter(x -> x.getCompte().equals(moi.getName()))
                .orElseThrow(() -> new NotFoundException("Réservation introuvable"));
        if (r.isAnnulee() || r.isRefusee())
            throw new ConflictException("Réservation déjà annulée ou refusée");

        // réservation faite avant l'ajout de RabbitMQ
        if (r.getReference() == null) r.setReference(UUID.randomUUID().toString());
        r.setAnnulee(true);
        r.setEnvoiEnAttente(true);
        producer.publier(reservations.save(r));
    }
}