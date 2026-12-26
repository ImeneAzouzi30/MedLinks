package com.medlinks.prescription.service;

import com.medlinks.prescription.dto.MedicineDto;

public interface MedicineVerificationService {
    MedicineDto verifyMedicineExists(Long medicineId);
}
