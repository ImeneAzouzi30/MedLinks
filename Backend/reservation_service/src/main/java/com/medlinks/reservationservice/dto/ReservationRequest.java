package com.medlinks.reservationservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record ReservationRequest(
        @Schema(description = "Compte du client", example = "16") @NotNull Long userId,
        @Schema(description = "Pharmacie choisie", example = "2") @NotNull Long pharmacieId,
        @Schema(description = "Médicament", example = "5") @NotNull Long medicamentId,
        @Schema(description = "Nombre de boîtes, 5 au plus", example = "2") @Min(1) int quantite,
        @Schema(description = "Ordonnance jointe, obligatoire si le médicament est sur ordonnance", example = "665f1c2ab7e4d3") @Pattern(regexp = "[A-Za-z0-9-]{1,64}") String ordonnanceId) {}
