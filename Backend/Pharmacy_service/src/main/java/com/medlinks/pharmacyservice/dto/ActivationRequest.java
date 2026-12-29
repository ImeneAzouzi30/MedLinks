package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

public record ActivationRequest(@Schema(description = "false pour désactiver la pharmacie", example = "true") @NotNull Boolean actif) {}
