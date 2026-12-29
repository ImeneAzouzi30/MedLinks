package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StockRequest(
        @Schema(description = "Médicament, dans medicine-service", example = "5") @NotNull Long medicamentId,
        @Schema(description = "Nombre de boîtes", example = "40") @Min(0) int quantite,
        @Schema(description = "Alerte à partir de cette quantité", example = "10") @Min(0) int seuilCritique) {}
