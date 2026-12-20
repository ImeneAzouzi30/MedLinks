package org.example.medicineservice.dto;


import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AlternativeRequest(

        @NotNull(message = "alternativeId is required")
        Long alternativeId,

        @Size(max = 255)
        String reason
) {
}