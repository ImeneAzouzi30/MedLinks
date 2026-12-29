package com.medlinks.reservationservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

// un panier concerne une seule pharmacie
public record PanierRequest(
        @Schema(description = "Compte du client", example = "16") @NotNull Long userId,
        @Schema(description = "Une seule pharmacie par panier", example = "2") @NotNull Long pharmacieId,
        @NotEmpty @Size(max = 10) List<@Valid @NotNull Ligne> lignes) {

    // ordonnanceId : obligatoire si le médicament est sur ordonnance ; la même peut servir à plusieurs lignes
    public record Ligne(@Schema(description = "Médicament", example = "5") @NotNull Long medicamentId,
                        @Schema(description = "Nombre de boîtes, 5 au plus", example = "2") @Min(1) int quantite,
                        @Schema(description = "Ordonnance jointe, obligatoire si le médicament est sur ordonnance", example = "665f1c2ab7e4d3") @Pattern(regexp = "[A-Za-z0-9-]{1,64}") String ordonnanceId) {}
}
