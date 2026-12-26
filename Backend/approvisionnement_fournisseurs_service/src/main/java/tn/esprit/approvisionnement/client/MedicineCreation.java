package tn.esprit.approvisionnement.client;

public record MedicineCreation(String name, String nationalId, String activeIngredient,
                               String dosage, String form, String laboratory, String category,
                               boolean prescriptionRequired, String description) {}