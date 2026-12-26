package com.medlinks.reservationservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

// un panier concerne une seule pharmacie
public record PanierRequest(
        @NotNull Long userId, @NotNull Long pharmacieId, @NotEmpty @Size(max = 10) List<@Valid @NotNull Ligne> lignes) {

    // ordonnanceId : obligatoire si le médicament est sur ordonnance ; la même peut servir à plusieurs lignes
    public record Ligne(@NotNull Long medicamentId, @Min(1) int quantite,
                        @Pattern(regexp = "[A-Za-z0-9-]{1,64}") String ordonnanceId) {}
}
