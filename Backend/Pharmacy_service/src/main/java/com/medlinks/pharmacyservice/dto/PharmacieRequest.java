package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import com.medlinks.pharmacyservice.entity.TypePharmacie;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.DayOfWeek;

public record PharmacieRequest(
        @Schema(description = "Nom affiché", example = "Pharmacie El Amal") @NotBlank String nom,
        @Schema(description = "Rue et numéro", example = "12 rue de Marseille") @NotBlank String adresse,
        @Schema(description = "Ville", example = "Tunis") @NotBlank String ville,
        @Schema(description = "Téléphone tunisien, facultatif", example = "71 000 000") @Pattern(regexp = "|" + Telephone.FORMAT, message = Telephone.MESSAGE) String telephone,
        @Schema(description = "Latitude", example = "36.8008") @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
        @Schema(description = "Longitude", example = "10.1830") @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
        @Schema(description = "Pharmacie de jour ou de nuit", example = "JOUR") @NotNull TypePharmacie typePharmacie,
        @Schema(description = "Seulement pour l'administrateur : un pharmacien crée sa propre pharmacie", nullable = true) Long proprietaireId,
        @NotNull @Valid PharmacienRequest pharmacien,
        @Schema(description = "Jour de fermeture, facultatif", example = "SUNDAY") DayOfWeek jourRepos) {}
