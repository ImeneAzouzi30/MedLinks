package com.medlinks.prescription.service;

import com.medlinks.prescription.client.MedicineClient;
import com.medlinks.prescription.dto.MedicineDto;
import com.medlinks.prescription.exception.BadGatewayException;
import com.medlinks.prescription.exception.ResourceNotFoundException;
import com.medlinks.prescription.exception.ServiceUnavailableException;
import feign.FeignException;
import feign.codec.DecodeException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.medicine.stub", havingValue = "false", matchIfMissing = true)
public class FeignMedicineVerificationService implements MedicineVerificationService {

    private final MedicineClient medicineClient;

    @Override
    public MedicineDto verifyMedicineExists(Long medicineId) {
        try {
            log.debug("Vérification synchrone OpenFeign du médicament ID={}", medicineId);
            return medicineClient.getMedicineById(medicineId);
        } catch (FeignException.NotFound ex) {
            throw new ResourceNotFoundException("Médicament introuvable dans medicine-service avec l'ID: " + medicineId);
        } catch (DecodeException ex) {
            log.error("Réponse JSON invalide de medicine-service pour ID={}", medicineId, ex);
            throw new BadGatewayException("Réponse invalide reçue de medicine-service", ex);
        } catch (FeignException ex) {
            log.error("medicine-service indisponible lors de la vérification du médicament ID={}", medicineId, ex);
            throw new ServiceUnavailableException("Le service medicine-service est actuellement indisponible", ex);
        }
    }
}
