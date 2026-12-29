package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;

public record StockUpdateRequest(
        @Schema(description = "Nouvelle quantité, facultative", example = "25") @Min(0) Integer quantite,
        @Schema(description = "Nouveau seuil, facultatif", example = "10") @Min(0) Integer seuilCritique) {}


