package com.medlinks.pharmacyservice.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StockRequest(@NotNull Long medicamentId, @Min(0) int quantite, @Min(0) int seuilCritique) {}
