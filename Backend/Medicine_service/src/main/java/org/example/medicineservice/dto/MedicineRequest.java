package org.example.medicineservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.example.medicineservice.entity.MedicineStatus;

public record MedicineRequest(

        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 150)
        String name,

        @Size(max = 50)
        String nationalId,

        @NotBlank(message = "Le principe actif est obligatoire")
        @Size(max = 150)
        String activeIngredient,

        @NotBlank(message = "Le dosage est obligatoire")
        @Size(max = 50)
        String dosage,

        @NotBlank(message = "La forme est obligatoire")
        @Size(max = 50)
        String form,

        @Size(max = 100)
        String laboratory,

        @Size(max = 100)
        String category,

        @NotNull(message = "Indiquez si une ordonnance est nécessaire")
        Boolean prescriptionRequired,

        @Size(max = 1000)
        String description,

        MedicineStatus status,

        /** Nouvelle photo ; absente à la modification, l'ancienne est gardée. */
        @Size(max = 700000, message = "La photo est trop lourde")
        @Pattern(regexp = "data:image/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}", message = "La photo doit être une image JPG ou PNG")
        String imageUrl
) {
}