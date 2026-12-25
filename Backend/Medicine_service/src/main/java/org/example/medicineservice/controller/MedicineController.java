package org.example.medicineservice.controller;


import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.example.medicineservice.dto.MedicineRequest;
import org.example.medicineservice.dto.MedicineResponse;
import org.example.medicineservice.service.MedicineService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping("/api/medicines")
@Tag(name = "Medicines", description = "Référentiel des médicaments et substituts")
public class MedicineController {

    private final MedicineService medicineService;

    public MedicineController(MedicineService medicineService) {
        this.medicineService = medicineService;
    }

    // ------------------------------------------------------------------ Medicine

    @GetMapping
    @Operation(summary = "Lister tous les médicaments")
    @ApiResponse(responseCode = "200", description = "Liste des médicaments")
    public List<MedicineResponse> findAll() {
        return medicineService.findAll();
    }

    @GetMapping("/search")
    @Operation(summary = "Rechercher par nom (partiel) ou par principe actif")
    @ApiResponse(responseCode = "200", description = "Résultats de la recherche")
    @ApiResponse(responseCode = "400", description = "Aucun critère fourni")
    public List<MedicineResponse> search(
            @Parameter(description = "Nom (recherche partielle)", example = "doli") @RequestParam(required = false) String name,
            @Parameter(description = "Principe actif exact", example = "Paracétamol") @RequestParam(required = false) String activeIngredient) {
        return medicineService.search(name, activeIngredient);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir un médicament par id")
    @ApiResponse(responseCode = "200", description = "Médicament trouvé")
    @ApiResponse(responseCode = "404", description = "Médicament introuvable")
    public MedicineResponse findById(@Parameter(example = "1") @PathVariable Long id) {
        return medicineService.findById(id);
    }

    @GetMapping("/{id}/image")
    @Operation(summary = "Photo d'un médicament")
    @ApiResponse(responseCode = "200", description = "Photo")
    @ApiResponse(responseCode = "404", description = "Médicament ou photo introuvable")
    public ResponseEntity<byte[]> image(@Parameter(example = "1") @PathVariable Long id) {
        MedicineService.Photo photo = medicineService.photo(id);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(photo.type()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic()).body(photo.contenu());
    }

    @PostMapping
    @Operation(summary = "Créer un médicament")
    @ApiResponse(responseCode = "201", description = "Médicament créé")
    @ApiResponse(responseCode = "400", description = "Données invalides")
    @ApiResponse(responseCode = "409", description = "Médicament déjà existant")
    public ResponseEntity<MedicineResponse> create(@Valid @RequestBody MedicineRequest request) {
        MedicineResponse created = medicineService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un médicament")
    @ApiResponse(responseCode = "200", description = "Médicament modifié")
    @ApiResponse(responseCode = "400", description = "Données invalides")
    @ApiResponse(responseCode = "404", description = "Médicament introuvable")
    @ApiResponse(responseCode = "409", description = "Médicament déjà existant")
    public MedicineResponse update(@Parameter(example = "1") @PathVariable Long id,
                                   @Valid @RequestBody MedicineRequest request) {
        return medicineService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer un médicament", description = "Supprime aussi ses liens de substitution.")
    @ApiResponse(responseCode = "204", description = "Médicament supprimé")
    @ApiResponse(responseCode = "404", description = "Médicament introuvable")
    public ResponseEntity<Void> delete(@Parameter(example = "1") @PathVariable Long id) {
        medicineService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
