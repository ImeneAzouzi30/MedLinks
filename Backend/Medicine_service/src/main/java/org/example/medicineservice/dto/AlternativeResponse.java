package org.example.medicineservice.dto;

public record AlternativeResponse(
        Long id,
        Long medicineId,
        Long alternativeId,
        String alternativeName,
        String alternativeDosage,
        String alternativeForm,
        String reason
) {
}