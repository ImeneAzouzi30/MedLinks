package com.medlinks.reservationservice.controller;

import com.medlinks.reservationservice.dto.*;
import com.medlinks.reservationservice.entity.StatutReservation;
import com.medlinks.reservationservice.service.AccesReservation;
import com.medlinks.reservationservice.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
@Tag(name = "Réservations", description = "Réservation d'un médicament dans une pharmacie")
public class ReservationController {
    private final ReservationService service;
    private final AccesReservation acces;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Réserver un médicament (statut EN_ATTENTE)", description = "Le client est la personne connectée.")
    @ApiResponse(responseCode = "201", description = "Réservation créée, la pharmacie est prévenue")
    @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content)
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable ou sans ce médicament", content = @Content)
    @ApiResponse(responseCode = "409", description = "Stock insuffisant ou pharmacie non validée", content = @Content)
    @ApiResponse(responseCode = "503", description = "Pharmacy_service indisponible", content = @Content)
    public ReservationResponse creer(@Valid @RequestBody ReservationRequest r) {
        return service.creer(acces.moi(), r);
    }

    @PostMapping("/panier")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Réserver plusieurs médicaments d'une même pharmacie",
            description = "Le client est la personne connectée. Une réservation par médicament, toutes avec le même code de panier. Tout est créé, ou rien.")
    @ApiResponse(responseCode = "201", description = "Réservations créées, la pharmacie est prévenue")
    @ApiResponse(responseCode = "400", description = "Panier vide, médicament en double ou quantité trop grande", content = @Content)
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable ou sans l'un des médicaments", content = @Content)
    @ApiResponse(responseCode = "409", description = "Stock insuffisant ou médicament déjà réservé", content = @Content)
    public List<ReservationResponse> creerPanier(@Valid @RequestBody PanierRequest p) {
        return service.creerPanier(acces.moi(), p);
    }

    @PatchMapping("/panier/{panier}")
    @Operation(summary = "Confirmer ou refuser tout ce qui est en attente dans un panier (pharmacien)")
    @ApiResponse(responseCode = "200", description = "Décision enregistrée")
    @ApiResponse(responseCode = "400", description = "Motif de refus manquant", content = @Content)
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Le statut ne permet pas cette action", content = @Content)
    public List<ReservationResponse> deciderPanier(@PathVariable String panier, @Valid @RequestBody DecisionRequest d) {
        acces.pharmacieDuPanier(panier);
        return service.deciderPanier(panier, d);
    }

    @PatchMapping("/panier/{panier}/remise")
    @Operation(summary = "Panier remis au client (pharmacien)")
    @ApiResponse(responseCode = "200", description = "Panier terminé, statut RETIREE")
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Le statut ne permet pas cette action", content = @Content)
    public List<ReservationResponse> remettrePanier(@PathVariable String panier) {
        acces.pharmacieDuPanier(panier);
        return service.remettrePanier(panier);
    }

    @PatchMapping("/panier/{panier}/annulation")
    @Operation(summary = "Annuler un panier confirmé (pharmacien)")
    @ApiResponse(responseCode = "200", description = "Panier annulé, stock rendu et client prévenu")
    @ApiResponse(responseCode = "400", description = "Motif manquant", content = @Content)
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Le statut ne permet pas cette action", content = @Content)
    public List<ReservationResponse> annulerPanierParPharmacie(@PathVariable String panier,
                                                               @Valid @RequestBody AnnulationRequest a) {
        acces.pharmacieDuPanier(panier);
        return service.annulerPanierParPharmacie(panier, a);
    }

    @DeleteMapping("/panier/{panier}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Annuler un panier en attente ou confirmé (client)")
    @ApiResponse(responseCode = "204", description = "Panier annulé")
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Le statut ne permet pas cette action", content = @Content)
    public void annulerPanier(@PathVariable String panier) {
        acces.clientDuPanier(panier);
        service.annulerPanier(panier);
    }

    @PatchMapping("/masquage")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer des réservations terminées de la liste du client",
            description = "Elles sont marquées « masquee » : la pharmacie les garde dans son historique.")
    @ApiResponse(responseCode = "204", description = "Réservations masquées")
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Une réservation est encore en cours", content = @Content)
    public void masquer(@Valid @RequestBody MasquageRequest m) {
        acces.clientDeToutes(m.ids());
        service.masquer(m.ids());
    }

    @GetMapping
    @Operation(summary = "Mes réservations, celles d'une pharmacie ou par code",
            description = "Sans userId, pharmacieId ni code : celles de la personne connectée.")
    @ApiResponse(responseCode = "200", description = "Liste, de la plus récente à la plus ancienne")
    public List<ReservationResponse> rechercher(@RequestParam(required = false) Long userId,
                                                @RequestParam(required = false) Long pharmacieId,
                                                @RequestParam(required = false) String code,
                                                @RequestParam(required = false) StatutReservation statut) {
        if (userId == null && pharmacieId == null && code == null) userId = acces.moi();
        acces.recherche(userId, pharmacieId, code);
        return service.rechercher(userId, pharmacieId, code, statut);
    }

    @GetMapping("/admin")
    @Operation(summary = "Toutes les réservations (administrateur)")
    public List<ReservationResponse> toutesPourAdministrateur() {
        acces.administrateur();
        return service.toutes();
    }

    // le service d'ordonnances s'en sert pour savoir quelle pharmacie peut lire, et ce que le client peut supprimer
    @GetMapping("/ordonnances/{ordonnanceId}")
    @Operation(summary = "Réservations liées à une ordonnance", description = "Seulement celles que le compte peut voir.")
    public List<ReservationResponse> parOrdonnance(@PathVariable String ordonnanceId) {
        return service.parOrdonnance(ordonnanceId, acces::peutVoir);
    }

    @GetMapping("/statistiques")
    @Operation(summary = "Nombre de réservations et médicaments les plus demandés (administrateur)")
    public StatistiquesResponse statistiques() {
        acces.administrateur();
        return service.statistiques();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter une réservation")
    @ApiResponse(responseCode = "200", description = "Réservation trouvée")
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    public ReservationResponse get(@PathVariable Long id) {
        acces.lecture(id);
        return service.get(id);
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Confirmer ou refuser (pharmacien)", description = "Le stock est bloqué à la confirmation : le statut passe à CONFIRMEE juste après.")
    @ApiResponse(responseCode = "200", description = "Décision enregistrée")
    @ApiResponse(responseCode = "400", description = "Motif de refus manquant", content = @Content)
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Réservation terminée ou stock insuffisant",
            content = @Content)
    public ReservationResponse decider(@PathVariable Long id, @Valid @RequestBody DecisionRequest d) {
        acces.pharmacieDe(id);
        return service.decider(id, d);
    }

    @PatchMapping("/{id}/remise")
    @Operation(summary = "Boîtes remises au client (pharmacien)")
    @ApiResponse(responseCode = "200", description = "Réservation terminée, statut RETIREE")
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Réservation non confirmée ou déjà terminée", content = @Content)
    public ReservationResponse remettre(@PathVariable Long id) {
        acces.pharmacieDe(id);
        return service.remettre(id);
    }

    @PatchMapping("/{id}/annulation")
    @Operation(summary = "Annuler une réservation confirmée (pharmacien)")
    @ApiResponse(responseCode = "200", description = "Réservation annulée, stock rendu et client prévenu")
    @ApiResponse(responseCode = "400", description = "Motif manquant", content = @Content)
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Réservation non confirmée ou déjà terminée", content = @Content)
    public ReservationResponse annulerParPharmacie(@PathVariable Long id, @Valid @RequestBody AnnulationRequest a) {
        acces.pharmacieDe(id);
        return service.annulerParPharmacie(id, a);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Annuler une réservation en attente ou confirmée (client)",
            description = "La réservation est conservée avec le statut ANNULEE et le stock est rendu.")
    @ApiResponse(responseCode = "204", description = "Réservation annulée")
    @ApiResponse(responseCode = "404", description = "Réservation introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Réservation déjà terminée ou expirée", content = @Content)
    public void annuler(@PathVariable Long id) {
        acces.clientDe(id);
        service.annuler(id);
    }
}
