package com.medlinks.pharmacyservice.dto;

import jakarta.validation.constraints.NotNull;

public record GardeRequest(@NotNull Boolean gardeActive) {}
