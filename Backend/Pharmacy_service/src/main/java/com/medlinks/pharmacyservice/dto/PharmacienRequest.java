package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// provisoire : ces coordonnées viendront du User_service
public record PharmacienRequest(
        @Schema(description = "Nom", example = "Ben Salah") @NotBlank @Size(max = 255) String nom,
        @Schema(description = "Prénom", example = "Amira") @NotBlank @Size(max = 255) String prenom,
        @Schema(description = "E-mail", example = "pharmacien@example.com") @NotBlank @Email @Size(max = 255) String email,
        @Schema(description = "Téléphone", example = "20 000 001") @NotBlank @Pattern(regexp = Telephone.FORMAT, message = Telephone.MESSAGE) String telephone,
        @Schema(description = "Numéro d'inscription à l'ordre", example = "P-1234") @NotBlank @Size(max = 255) String numeroOrdre) {}
