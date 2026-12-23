package com.medlinks.pharmacyservice.dto;

import com.medlinks.pharmacyservice.entity.TypePharmacie;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.DayOfWeek;
import java.time.LocalTime;

public record PharmacieRequest(
        @NotBlank String nom, @NotBlank String adresse, @NotBlank String ville,
        @Pattern(regexp = "|" + Telephone.FORMAT, message = Telephone.MESSAGE) String telephone,
        @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
        @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
        @NotNull TypePharmacie typePharmacie,
        @NotNull Long proprietaireId,
        @NotNull @Valid PharmacienRequest pharmacien,
        // facultatifs : sans eux, les horaires du type de pharmacie s'appliquent
        LocalTime heureOuverture, LocalTime heureFermeture, DayOfWeek jourRepos) {}
