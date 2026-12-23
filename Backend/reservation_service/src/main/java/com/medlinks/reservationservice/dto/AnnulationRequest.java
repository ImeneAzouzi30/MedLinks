package com.medlinks.reservationservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AnnulationRequest(@NotBlank @Size(max = 255) String motif) {}
