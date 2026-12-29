package tn.esprit.approvisionnement.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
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

    // ---------- fournisseur connecté : son profil seulement ----------

    @Operation(summary = "FOURNISSEUR : créer mon profil")
    @PostMapping("/ajout")
    @ResponseStatus(HttpStatus.CREATED)
    public FournisseurDto add(@Valid @RequestBody FournisseurDto dto, Authentication auth) {
        return service.addfournisseur(dto, auth.getName());
    }

    @Operation(summary = "FOURNISSEUR : voir mon profil")
    @GetMapping("/me")
    public FournisseurDto monProfil(Authentication auth) {
        return service.getByUserId(auth.getName());
    }

    @Operation(summary = "FOURNISSEUR : modifier mon profil")
    @PutMapping("/me")
    public FournisseurDto modifierMonProfil(@Valid @RequestBody FournisseurDto dto,
                                            Authentication auth) {
        return service.updatefournisseur(dto, auth.getName());
    }

    @Operation(summary = "FOURNISSEUR : supprimer mon profil et mes offres")
    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimerMonProfil(Authentication auth) {
        service.deletefournisseur(auth.getName());
    }

    // ---------- autres rôles : liste et recherches ----------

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

    // ---------- administrateur ----------

    @Operation(summary = "ADMIN : valider un fournisseur par son nom")
    @PatchMapping("/valider")
    public FournisseurDto valider(@RequestParam String nom) {
        return service.validerfournisseur(nom);
    }

    @Operation(summary = "ADMIN : désactiver (refuser) un fournisseur par son nom")
    @PatchMapping("/desactiver")
    public FournisseurDto desactiver(@RequestParam String nom) {
        return service.desactiverfournisseur(nom);
    }
}