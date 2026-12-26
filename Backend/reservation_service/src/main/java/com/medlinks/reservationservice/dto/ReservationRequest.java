package com.medlinks.reservationservice.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record ReservationRequest(
        @NotNull Long userId, @NotNull Long pharmacieId, @NotNull Long medicamentId, @Min(1) int quantite,
        @Pattern(regexp = "[A-Za-z0-9-]{1,64}") String ordonnanceId) {}
