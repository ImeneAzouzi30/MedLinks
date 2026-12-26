package com.medlinks.prescription.service;

import com.medlinks.prescription.dto.MedicineDto;
import com.medlinks.prescription.exception.ResourceNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@ConditionalOnProperty(name = "app.medicine.stub", havingValue = "true")
public class StubMedicineVerificationService implements MedicineVerificationService {

    @Override
    public MedicineDto verifyMedicineExists(Long medicineId) {
        if (medicineId == null || medicineId <= 0) {
            throw new ResourceNotFoundException("Médicament introuvable (stub) avec l'ID: " + medicineId);
        }
        log.debug("[STUB DEV] Médicament ID={} considéré comme existant", medicineId);
        return new MedicineDto(medicineId, "Médicament #" + medicineId, true);
    }
}
