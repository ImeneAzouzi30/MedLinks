package com.medlinks.reservationservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

public record DecisionRequest(
        @Schema(description = "true pour confirmer, false pour refuser", example = "false") @NotNull Boolean confirmee,
        @Schema(description = "Obligatoire pour un refus", example = "Médicament réservé à un autre patient") String motifRefus) {}
