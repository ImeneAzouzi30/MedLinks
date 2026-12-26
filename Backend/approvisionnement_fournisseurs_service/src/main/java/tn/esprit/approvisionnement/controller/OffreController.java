package tn.esprit.approvisionnement.controller;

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

    // ---------- consultation ----------

    @GetMapping
    public List<OffreDto> show() {
        return service.show();
    }

    @GetMapping("/{id}")
    public OffreDto getById(@PathVariable Long id) {
        return service.getoffrebyid(id);
    }

    @GetMapping("/fournisseur/{fournisseurId}")
    public List<OffreDto> offresDuFournisseur(@PathVariable Long fournisseurId) {
        return service.offresdufournisseur(fournisseurId);
    }

    @GetMapping("/mes-offres")
    public List<OffreDto> mesOffres(@RequestHeader("X-User-Id") Long userId) {
        return service.mesoffres(userId);
    }

    // liste de choix lors de l'ajout d'une offre
    @GetMapping("/medicaments")
    public List<MedicamentChoix> medicaments(@RequestParam(required = false) String nom) {
        return service.chercherMedicaments(nom);
    }

    @PostMapping("/medicaments")
    @ResponseStatus(HttpStatus.CREATED)
    public MedicamentChoix ajouterMedicament(@Valid @RequestBody NouveauMedicamentDto dto,
                                             @RequestHeader("X-User-Id") Long userId) {
        return service.ajouterMedicament(dto, userId);
    }

    @PutMapping("/{id}")
    public OffreDto update(@PathVariable Long id,
                           @Valid @RequestBody OffreModificationDto dto,
                           @RequestHeader("X-User-Id") Long userId) {
        return service.updateoffre(id, dto, userId);
    }

    // ---------- recherches ----------

    @GetMapping("/search/medicament")
    public List<OffreDto> searchByMedicament(@RequestParam String nom) {
        return service.searchByMedicament(nom);
    }

    @GetMapping("/search/fournisseur")
    public List<OffreDto> searchByFournisseur(@RequestParam String nom) {
        return service.searchByFournisseur(nom);
    }

    @GetMapping("/search/type")
    public List<OffreDto> searchByType(@RequestParam TypeFournisseur type) {
        return service.searchByType(type);
    }

    @GetMapping("/search/gouvernorat")
    public List<OffreDto> searchByGouvernorat(@RequestParam String gouvernorat) {
        return service.searchByGouvernorat(gouvernorat);
    }

    // ---------- gestion par le fournisseur connecté ----------

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OffreDto add(@Valid @RequestBody OffreDto dto,
                        @RequestHeader("X-User-Id") Long userId) {
        return service.addoffre(dto, userId);
    }


    @PatchMapping("/{id}/status")
    public OffreDto changerStatut(@PathVariable Long id,
                                  @Valid @RequestBody StatutRequest req,
                                  @RequestHeader("X-User-Id") Long userId) {
        return service.changerstatut(id, req.statut(), userId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id,
                       @RequestHeader("X-User-Id") Long userId) {
        service.deleteoffre(id, userId);
    }
}