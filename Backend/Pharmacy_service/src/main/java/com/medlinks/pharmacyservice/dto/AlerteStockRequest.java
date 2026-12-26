package com.medlinks.pharmacyservice.dto;

import jakarta.validation.constraints.NotNull;

public record AlerteStockRequest(@NotNull Long userId, @NotNull Long medicamentId) {}
