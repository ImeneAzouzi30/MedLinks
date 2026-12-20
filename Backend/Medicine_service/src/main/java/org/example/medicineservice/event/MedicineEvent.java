package org.example.medicineservice.event;

/**
 * Message publié sur RabbitMQ quand un médicament change.
 * type : MedicineCreated | MedicineUpdated | MedicineDeleted
 */
public record MedicineEvent(
        String type,
        Long medicineId,
        String name,
        String activeIngredient,
        String occurredAt
) {
}
