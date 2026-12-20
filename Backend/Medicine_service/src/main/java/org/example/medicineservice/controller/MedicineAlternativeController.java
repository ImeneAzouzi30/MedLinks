package org.example.medicineservice.controller;


import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.example.medicineservice.dto.AlternativeRequest;
import org.example.medicineservice.dto.AlternativeResponse;
import org.example.medicineservice.service.MedicineService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/medicines")
@Tag(name = "Medicine Alternatives", description = "Substituts d'un médicament")
public class MedicineAlternativeController {

    private final MedicineService medicineService;

    public MedicineAlternativeController(MedicineService medicineService) {
        this.medicineService = medicineService;
    }


    @GetMapping("/{id}/alternatives")
    @Operation(summary = "Lister les substituts d'un médicament")
    @ApiResponse(responseCode = "200", description = "Liste des substituts")
    @ApiResponse(responseCode = "404", description = "Médicament introuvable")
    public List<AlternativeResponse> getAlternatives(@Parameter(example = "1") @PathVariable Long id) {
        return medicineService.getAlternatives(id);
    }

    @PostMapping("/{id}/alternatives")
    @Operation(summary = "Ajouter un substitut à un médicament")
    @ApiResponse(responseCode = "201", description = "Substitut ajouté")
    @ApiResponse(responseCode = "400", description = "Données invalides ou médicament = son propre substitut")
    @ApiResponse(responseCode = "404", description = "Médicament ou substitut introuvable")
    @ApiResponse(responseCode = "409", description = "Substitut déjà enregistré")
    public ResponseEntity<AlternativeResponse> addAlternative(@Parameter(example = "1") @PathVariable Long id,
                                                              @Valid @RequestBody AlternativeRequest request) {
        AlternativeResponse created = medicineService.addAlternative(id, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{altId}").buildAndExpand(created.alternativeId()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @DeleteMapping("/{id}/alternatives/{altId}")
    @Operation(summary = "Retirer un substitut", description = "altId = id du médicament de substitution.")
    @ApiResponse(responseCode = "204", description = "Substitut retiré")
    @ApiResponse(responseCode = "404", description = "Médicament ou lien introuvable")
    public ResponseEntity<Void> removeAlternative(@Parameter(example = "1") @PathVariable Long id,
                                                  @Parameter(example = "2") @PathVariable Long altId) {
        medicineService.removeAlternative(id, altId);
        return ResponseEntity.noContent().build();
    }
}
