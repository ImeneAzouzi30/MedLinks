package com.medlinks.pharmacyservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// provisoire : ces coordonnées viendront du User_service
public record PharmacienRequest(
        @NotBlank @Size(max = 255) String nom, @NotBlank @Size(max = 255) String prenom,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Pattern(regexp = Telephone.FORMAT, message = Telephone.MESSAGE) String telephone,
        @NotBlank @Size(max = 255) String numeroOrdre) {}
