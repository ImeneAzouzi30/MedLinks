package com.medlinks.pharmacyservice.dto;

import jakarta.validation.constraints.NotNull;

public record ActivationRequest(@NotNull Boolean actif) {}
