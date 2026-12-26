package tn.esprit.approvisionnement.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.esprit.approvisionnement.dto.FournisseurDto;
import tn.esprit.approvisionnement.entity.StatutValidation;
import tn.esprit.approvisionnement.entity.TypeFournisseur;
import tn.esprit.approvisionnement.service.IFournisseur;
import java.util.List;

@RestController
@RequestMapping("/api/fournisseurs")
@RequiredArgsConstructor
@Tag(name = "Fournisseurs")
public class FournisseurController {
    private final IFournisseur service;

    @GetMapping("/show")
    public List<FournisseurDto> show() {
        return service.show();
    }

    @GetMapping("/search/statut")
    public List<FournisseurDto> searchByStatut(@RequestParam StatutValidation statut) {
        return service.searchByStatut(statut);
    }

    @GetMapping("/search/type")
    public List<FournisseurDto> searchByType(@RequestParam TypeFournisseur type) {
        return service.searchByType(type);
    }

    @GetMapping("/search/gouvernorat")
    public List<FournisseurDto> searchByGouvernorat(@RequestParam String gouvernorat) {
        return service.searchByGouvernorat(gouvernorat);
    }

    @GetMapping("/search/nom")
    public List<FournisseurDto> searchByNom(@RequestParam String nom) {
        return service.searchByNom(nom);
    }
    @GetMapping("/{id}")
    public FournisseurDto getById(@PathVariable Long id) {
        return service.getfournisseurbyid(id);
    }

    @PostMapping("/ajout")
    @ResponseStatus(HttpStatus.CREATED)
    public FournisseurDto add(@Valid @RequestBody FournisseurDto dto,
                              // TEMPORAIRE : à remplacer par l'id de l'utilisateur connecté
                              @RequestHeader(value = "X-User-Id", required = false) Long userId) {
        return service.addfournisseur(dto, userId);
    }

    @PutMapping("/miseajour/{id}")
    public FournisseurDto update(@PathVariable Long id, @Valid @RequestBody FournisseurDto dto) {
        return service.updatefournisseur(id,dto);
    }

    @PatchMapping("/{id}/validate")
    public FournisseurDto valider(@PathVariable Long id,
                                  @RequestParam boolean approuve) {
        return service.validerfournisseur(id, approuve);
    }

    @DeleteMapping("/supprimer/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.deletefournisseur(id);
    }
    @GetMapping("/me")
    public FournisseurDto monProfil(@RequestHeader("X-User-Id") Long userId) {
        return service.getByUserId(userId);
    }
}