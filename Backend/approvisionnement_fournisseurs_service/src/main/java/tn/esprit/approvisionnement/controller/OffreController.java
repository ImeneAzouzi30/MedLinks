package tn.esprit.approvisionnement.controller;

import tn.esprit.approvisionnement.exception.NotFoundException;
import io.swagger.v3.oas.annotations.Operation;
import org.springframework.security.core.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.esprit.approvisionnement.dto.*;
import tn.esprit.approvisionnement.entity.TypeFournisseur;
import tn.esprit.approvisionnement.service.IOffre;

import java.util.List;

@RestController
@RequestMapping("/api/offres")
@RequiredArgsConstructor
@Tag(name = "Offres")
public class OffreController {
    private final IOffre service;

    // ---------- fournisseur connecté ----------

    @Operation(summary = "FOURNISSEUR : liste déroulante des noms de médicaments")
    @GetMapping("/medicaments")
    public List<MedicamentChoix> medicaments(@RequestParam(required = false) String nom) {
        return service.chercherMedicaments(nom);
    }

    @Operation(summary = "FOURNISSEUR : ajouter un médicament absent de la liste")
    @PostMapping("/medicaments")
    @ResponseStatus(HttpStatus.CREATED)
    public MedicamentChoix ajouterMedicament(@Valid @RequestBody NouveauMedicamentDto dto,
                                             Authentication auth) {
        return service.ajouterMedicament(dto, auth.getName());
    }

    @Operation(summary = "FOURNISSEUR : créer une offre avec le nom du médicament")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OffreDto add(@Valid @RequestBody OffreDto dto, Authentication auth) {
        return service.addoffre(dto, auth.getName());
    }

    @Operation(summary = "FOURNISSEUR : voir mes offres")
    @GetMapping("/mes-offres")
    public List<OffreDto> mesOffres(Authentication auth) {
        return service.mesoffres(auth.getName());
    }

    @Operation(summary = "FOURNISSEUR : modifier mon offre (jamais le médicament)")
    @PutMapping("/{id}")
    public OffreDto update(@PathVariable Long id,
                           @Valid @RequestBody OffreModificationDto dto,
                           Authentication auth) {
        return service.updateoffre(id, dto, auth.getName());
    }

    @Operation(summary = "FOURNISSEUR : changer le statut de mon offre")
    @PatchMapping("/{id}/status")
    public OffreDto changerStatut(@PathVariable Long id,
                                  @Valid @RequestBody StatutRequest req,
                                  Authentication auth) {
        return service.changerstatut(id, req.statut(), auth.getName());
    }

    @Operation(summary = "FOURNISSEUR : supprimer mon offre")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication auth) {
        service.deleteoffre(id, auth.getName());
    }

    // ---------- consultation : visiteur et patient (solidaires), pharmacien (laboratoires), admin (tout) ----------

    @GetMapping
    public List<OffreDto> show(Authentication auth) {
        return visibles(service.show(estAdmin(auth)), auth);
    }

    @GetMapping("/{id}")
    public OffreDto getById(@PathVariable Long id, Authentication auth) {
        OffreDto offre = service.getoffrebyid(id, estAdmin(auth));
        if (!Visibilite.peutVoir(offre, auth))
            throw new NotFoundException("Offre introuvable : " + id);
        return offre;
    }

    @GetMapping("/search/medicament")
    public List<OffreDto> searchByMedicament(@RequestParam String nom, Authentication auth) {
        return visibles(service.searchByMedicament(nom, estAdmin(auth)), auth);
    }

    @GetMapping("/search/fournisseur")
    public List<OffreDto> searchByFournisseur(@RequestParam String nom, Authentication auth) {
        return visibles(service.searchByFournisseur(nom, estAdmin(auth)), auth);
    }

    @GetMapping("/search/type")
    public List<OffreDto> searchByType(@RequestParam TypeFournisseur type, Authentication auth) {
        return visibles(service.searchByType(type, estAdmin(auth)), auth);
    }

    @GetMapping("/search/gouvernorat")
    public List<OffreDto> searchByGouvernorat(@RequestParam String gouvernorat, Authentication auth) {
        return visibles(service.searchByGouvernorat(gouvernorat, estAdmin(auth)), auth);
    }

    private List<OffreDto> visibles(List<OffreDto> offres, Authentication auth) {
        return offres.stream().filter(o -> Visibilite.peutVoir(o, auth)).toList();
    }

    private boolean estAdmin(Authentication auth) {
        return Visibilite.aRole(auth, "ADMIN");
    }
}