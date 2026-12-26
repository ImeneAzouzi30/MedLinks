package com.medlinks.prescription.model;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescriptionItem {

    @NotNull(message = "medicineId est obligatoire")
    @Positive(message = "medicineId doit être strictement positif")
    private Long medicineId;

    @NotNull(message = "prescribedQuantity est obligatoire")
    @Positive(message = "prescribedQuantity doit être strictement positif")
    private Integer prescribedQuantity;

    @NotNull(message = "durationInDays est obligatoire")
    @Positive(message = "durationInDays doit être strictement positif")
    private Integer durationInDays;

    /** Pharmacy chosen by the patient for this specific medicine line. */
    private Long pharmacyId;

    /** Per-item validation status — updated independently by the pharmacist. */
    @Builder.Default
    private ValidationStatus itemStatus = ValidationStatus.PENDING;
}
