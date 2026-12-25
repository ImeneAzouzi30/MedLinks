package org.example.medicineservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.example.medicineservice.entity.MedicineStatus;

public record MedicineRequest(

        @NotBlank(message = "name is required")
        @Size(max = 150)
        String name,

        @Size(max = 50)
        String nationalId,

        @NotBlank(message = "activeIngredient is required")
        @Size(max = 150)
        String activeIngredient,

        @NotBlank(message = "dosage is required")
        @Size(max = 50)
        String dosage,

        @NotBlank(message = "form is required")
        @Size(max = 50)
        String form,

        @Size(max = 100)
        String laboratory,

        @Size(max = 100)
        String category,

        @NotNull(message = "prescriptionRequired is required")
        Boolean prescriptionRequired,

        @Size(max = 1000)
        String description,

        MedicineStatus status,

        @Size(max = 700000, message = "image is too large")
        String imageUrl
) {
}