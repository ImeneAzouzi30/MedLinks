package com.medlinks.pharmacyservice.controller;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.StatutPharmacie;
import com.medlinks.pharmacyservice.entity.TypePharmacie;
import com.medlinks.pharmacyservice.service.AccesPharmacie;
import com.medlinks.pharmacyservice.service.PharmacieService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.Duration;
import java.util.List;


@RestController
@RequestMapping("/api/pharmacies")
@RequiredArgsConstructor
@Tag(name = "Pharmacies", description = "Gestion des pharmacies")
public class PharmacieController {
    private final PharmacieService service;
    private final AccesPharmacie acces;

    @GetMapping("/hello")
    @Operation(summary = "Vérifier que le service répond")
    public String hello() { return "Pharmacy service OK"; }

    @GetMapping
    @Operation(summary = "Liste des pharmacies, avec des filtres facultatifs")
    @ApiResponse(responseCode = "200", description = "Liste, vide si aucune pharmacie ne correspond")
    @ApiResponse(responseCode = "400", description = "Filtre invalide", content = @Content)
    public List<PharmacieResponse> lister(@RequestParam(required = false) String ville,
                                          @RequestParam(required = false) TypePharmacie typePharmacie,
                                          @RequestParam(required = false) Boolean gardeActive,
                                          @RequestParam(required = false) StatutPharmacie statut,
                                          @RequestParam(required = false) Boolean actif) {
        return service.lister(ville, typePharmacie, gardeActive, statut, actif);
    }

    @GetMapping("/disponibilites")
    @Operation(summary = "Pharmacies validées qui ont le médicament en stock")
    @ApiResponse(responseCode = "200", description = "Liste, vide si aucune pharmacie ne l'a")
    @ApiResponse(responseCode = "400", description = "medicamentId absent ou invalide", content = @Content)
    public List<DisponibiliteResponse> disponibilites(@RequestParam Long medicamentId,
                                                      @RequestParam(required = false) String ville) {
        return service.disponibilites(medicamentId, ville);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter une pharmacie")
    @ApiResponse(responseCode = "200", description = "Pharmacie trouvée")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    public PharmacieResponse get(@PathVariable Long id) { return service.get(id); }

    @GetMapping("/{id}/echeance")
    @Operation(summary = "Fin d'un délai qui ne compte que les heures d'ouverture, par exemple duree=PT3H")
    @ApiResponse(responseCode = "200", description = "Date de fin du délai")
    @ApiResponse(responseCode = "400", description = "Durée invalide", content = @Content)
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    public EcheanceResponse echeance(@PathVariable Long id, @RequestParam Duration duree) {
        return service.echeance(id, duree);
    }

    @GetMapping("/{id}/dossier")
    @Operation(summary = "Dossier de vérification : pharmacie, pharmacien et dates")
    @ApiResponse(responseCode = "200", description = "pharmacien est nul si ses coordonnées manquent")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    public DossierResponse dossier(@PathVariable Long id) { return service.dossier(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer une pharmacie (pharmacien ou administrateur), statut EN_ATTENTE")
    @ApiResponse(responseCode = "201", description = "Pharmacie créée, en attente de validation")
    @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content)
    @ApiResponse(responseCode = "409", description = "Ce pharmacien possède déjà une pharmacie", content = @Content)
    @ApiResponse(responseCode = "503", description = "Le service des utilisateurs est indisponible, réessayez plus tard", content = @Content)
    public PharmacieResponse creer(@Valid @RequestBody PharmacieRequest r, Authentication qui) {
        if (!acces.peutCreerPour(qui, r.proprietaireId()))
            throw new AccessDeniedException("Un pharmacien crée seulement sa propre pharmacie");
        acces.verifierProprietaire(qui, r.proprietaireId());
        return service.creer(r);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une pharmacie")
    @ApiResponse(responseCode = "200", description = "Pharmacie modifiée")
    @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content)
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    public PharmacieResponse modifier(@PathVariable Long id, @Valid @RequestBody PharmacieRequest r) {
        return service.modifier(id, r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer une pharmacie (administrateur)")
    @ApiResponse(responseCode = "204", description = "Pharmacie supprimée")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    public void supprimer(@PathVariable Long id) { service.supprimer(id); }

    @PatchMapping("/{id}/validate")
    @Operation(summary = "Valider ou rejeter une pharmacie (administrateur)")
    @ApiResponse(responseCode = "200", description = "Décision enregistrée, le pharmacien est prévenu")
    @ApiResponse(responseCode = "400", description = "Le motif de rejet est obligatoire", content = @Content)
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Dossier incomplet", content = @Content)
    public PharmacieResponse valider(@PathVariable Long id, @Valid @RequestBody ValidationRequest v) {
        return service.valider(id, v);
    }

    @PatchMapping("/{id}/proprietaire")
    @Operation(summary = "Rattacher la pharmacie au compte d'un pharmacien (administrateur)")
    @ApiResponse(responseCode = "200", description = "Pharmacie rattachée")
    @ApiResponse(responseCode = "400", description = "Aucun compte pharmacien à ce numéro", content = @Content)
    @ApiResponse(responseCode = "409", description = "Ce pharmacien a déjà une pharmacie", content = @Content)
    public PharmacieResponse rattacher(@PathVariable Long id, @Valid @RequestBody ProprietaireRequest p, Authentication qui) {
        acces.verifierProprietaire(qui, p.proprietaireId());
        return service.rattacher(id, p.proprietaireId());
    }

    @PatchMapping("/{id}/activation")
    @Operation(summary = "Désactiver ou réactiver une pharmacie, sans rien supprimer")
    @ApiResponse(responseCode = "200", description = "Pharmacie mise à jour")
    @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content)
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    public PharmacieResponse changerActivation(@PathVariable Long id, @Valid @RequestBody ActivationRequest a) {
        return service.changerActivation(id, a);
    }

    @PatchMapping("/{id}/garde")
    @Operation(summary = "Activer ou désactiver la garde d'une pharmacie de jour")
    @ApiResponse(responseCode = "200", description = "Garde mise à jour")
    @ApiResponse(responseCode = "400", description = "Données invalides ou pharmacie de nuit", content = @Content)
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    public PharmacieResponse changerGarde(@PathVariable Long id, @Valid @RequestBody GardeRequest g) {
        return service.changerGarde(id, g);
    }
}