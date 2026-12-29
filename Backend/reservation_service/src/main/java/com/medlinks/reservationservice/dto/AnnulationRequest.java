package com.medlinks.reservationservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AnnulationRequest(@Schema(description = "Raison donnée au client", example = "Rupture de stock") @NotBlank @Size(max = 255) String motif) {}
