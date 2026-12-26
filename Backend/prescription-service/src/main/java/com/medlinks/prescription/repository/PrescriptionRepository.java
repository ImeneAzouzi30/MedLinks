package com.medlinks.prescription.repository;

import com.medlinks.prescription.model.Prescription;
import com.medlinks.prescription.model.ValidationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PrescriptionRepository extends MongoRepository<Prescription, String> {

    Page<Prescription> findByPatientId(Long patientId, Pageable pageable);

    Page<Prescription> findByValidationStatus(ValidationStatus validationStatus, Pageable pageable);

    Page<Prescription> findByPatientIdAndValidationStatus(Long patientId, ValidationStatus validationStatus, Pageable pageable);

    Optional<Prescription> findByIdAndPatientId(String id, Long patientId);

    List<Prescription> findByValidationStatusOrderByCreatedAtAsc(ValidationStatus validationStatus);
}
