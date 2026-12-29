package com.medlinks.pharmacyservice.controller;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.Operation;
import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.service.StockService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/pharmacies/{pharmacieId}/stocks")
@RequiredArgsConstructor
@Tag(name = "Stocks", description = "Médicaments disponibles dans une pharmacie")
public class StockController {
    private final StockService service;

    @GetMapping
    @Operation(summary = "Stock d'une pharmacie (alerte=true : seulement sous le seuil critique)")
    @ApiResponse(responseCode = "200", description = "Liste, vide si le stock est vide")
    public List<StockResponse> lister(@PathVariable Long pharmacieId,
                                      @RequestParam(required = false) Boolean alerte) {
        return service.lister(pharmacieId, alerte);
    }

    @GetMapping("/{medicamentId}")
    @Operation(summary = "Stock d'un médicament")
    @ApiResponse(responseCode = "200", description = "Stock trouvé")
    @ApiResponse(responseCode = "404", description = "Ce médicament n'est pas dans le stock", content = @Content)
    public StockResponse get(@PathVariable Long pharmacieId, @PathVariable Long medicamentId) {
        return service.get(pharmacieId, medicamentId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Ajouter un médicament au stock")
    @ApiResponse(responseCode = "201", description = "Médicament ajouté")
    @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content)
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable", content = @Content)
    @ApiResponse(responseCode = "409", description = "Ce médicament est déjà dans le stock", content = @Content)
    public StockResponse ajouter(@PathVariable Long pharmacieId, @Valid @RequestBody StockRequest r) {
        return service.ajouter(pharmacieId, r);
    }

    @PatchMapping("/{medicamentId}")
    @Operation(summary = "Changer la quantité ou le seuil critique")
    @ApiResponse(responseCode = "200", description = "Stock mis à jour")
    @ApiResponse(responseCode = "400", description = "Données invalides", content = @Content)
    @ApiResponse(responseCode = "404", description = "Ce médicament n'est pas dans le stock", content = @Content)
    public StockResponse modifier(@PathVariable Long pharmacieId, @PathVariable Long medicamentId,
                                  @Valid @RequestBody StockUpdateRequest r) {
        return service.modifier(pharmacieId, medicamentId, r);
    }

    @DeleteMapping("/{medicamentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Retirer un médicament du stock")
    @ApiResponse(responseCode = "204", description = "Médicament retiré")
    @ApiResponse(responseCode = "404", description = "Ce médicament n'est pas dans le stock", content = @Content)
    @ApiResponse(responseCode = "409", description = "Ce médicament est encore réservé par des clients", content = @Content)
    public void supprimer(@PathVariable Long pharmacieId, @PathVariable Long medicamentId) {
        service.supprimer(pharmacieId, medicamentId);
    }
}