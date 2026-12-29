package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

public record GardeRequest(@Schema(description = "true pour activer la garde", example = "true") @NotNull Boolean gardeActive) {}
