package org.example.medicineservice.dto;


import org.example.medicineservice.entity.MedicineStatus;

public record MedicineResponse(
        Long id,
        String name,
        String nationalId,
        String activeIngredient,
        String dosage,
        String form,
        String laboratory,
        String category,
        boolean prescriptionRequired,
        String description,
        MedicineStatus status,
        String imageUrl
) {
}