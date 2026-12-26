package com.medlinks.reservationservice.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ReservationRequest(
        @NotNull Long userId, @NotNull Long pharmacieId, @NotNull Long medicamentId, @Min(1) int quantite) {}
