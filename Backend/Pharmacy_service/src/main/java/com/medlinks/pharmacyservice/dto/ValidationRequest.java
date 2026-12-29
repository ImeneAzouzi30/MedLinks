package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;

public record ValidationRequest(
        @Schema(description = "true pour valider, false pour rejeter", example = "false") boolean valide,
        @Schema(description = "Obligatoire pour un rejet", example = "Diplôme illisible") @Size(max = 255) String motifRejet) {}
