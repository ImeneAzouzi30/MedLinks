package org.example.medicineservice.event;

/** Message publié quand un médicament est retiré du marché. */
public record MedicineWithdrawnEvent(
        String type,
        Long medicineId,
        String name,
        String activeIngredient,
        String motif,
        String occurredAt
) {
}
