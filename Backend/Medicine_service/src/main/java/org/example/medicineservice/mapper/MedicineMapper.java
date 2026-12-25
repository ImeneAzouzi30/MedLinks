package org.example.medicineservice.mapper;


import org.example.medicineservice.dto.AlternativeResponse;
import org.example.medicineservice.dto.MedicineRequest;
import org.example.medicineservice.dto.MedicineResponse;
import org.example.medicineservice.entity.Medicine;
import org.example.medicineservice.entity.MedicineAlternative;
import org.example.medicineservice.entity.MedicineStatus;

/** Conversion entités <-> DTO. */
public final class MedicineMapper {

    private MedicineMapper() {
    }

    public static Medicine toEntity(MedicineRequest request) {
        Medicine medicine = new Medicine();
        updateEntity(medicine, request);
        return medicine;
    }

    public static void updateEntity(Medicine medicine, MedicineRequest request) {
        medicine.setName(request.name().trim());
        medicine.setNationalId(request.nationalId() == null || request.nationalId().isBlank()
                ? null : request.nationalId().trim());
        medicine.setActiveIngredient(request.activeIngredient().trim());
        medicine.setDosage(request.dosage().trim());
        medicine.setForm(request.form().trim());
        medicine.setLaboratory(request.laboratory());
        medicine.setCategory(request.category());
        medicine.setPrescriptionRequired(Boolean.TRUE.equals(request.prescriptionRequired()));
        medicine.setDescription(request.description());
        medicine.setStatus(request.status() != null ? request.status() : MedicineStatus.ACTIVE);
        if (request.imageUrl() != null) medicine.setImageUrl(request.imageUrl());
    }

    public static MedicineResponse toResponse(Medicine m) {
        return new MedicineResponse(m.getId(), m.getName(), m.getNationalId(), m.getActiveIngredient(), m.getDosage(), m.getForm(),
                m.getLaboratory(), m.getCategory(), m.isPrescriptionRequired(), m.getDescription(), m.getStatus(), adresseImage(m));
    }

    /** Adresse de la photo plutôt que la photo : la liste reste légère. v change avec la photo, le navigateur peut la garder. */
    private static String adresseImage(Medicine m) {
        String image = m.getImageUrl();
        if (image == null || !image.startsWith("data:")) return image;
        return "/api/medicines/" + m.getId() + "/image?v=" + Integer.toHexString(image.hashCode());
    }

    public static AlternativeResponse toResponse(MedicineAlternative a) {
        Medicine alt = a.getAlternative();
        return new AlternativeResponse(a.getId(), a.getMedicine().getId(), alt.getId(), alt.getName(),
                alt.getDosage(), alt.getForm(), a.getReason());
    }
}
