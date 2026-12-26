package com.medlinks.reservationservice.dto;

import jakarta.validation.constraints.NotNull;

public record DecisionRequest(@NotNull Boolean confirmee, String motifRefus) {}
