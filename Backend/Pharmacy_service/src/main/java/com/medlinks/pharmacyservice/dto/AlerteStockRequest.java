package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

public record AlerteStockRequest(@Schema(description = "Compte du client", example = "16") @NotNull Long userId,
        @Schema(description = "Médicament attendu", example = "5") @NotNull Long medicamentId) {}
