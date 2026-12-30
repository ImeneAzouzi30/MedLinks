package com.medlinks.prescription.service;

import com.medlinks.prescription.client.ReservationClient;
import com.medlinks.prescription.dto.*;
import com.medlinks.prescription.exception.ConflictException;
import com.medlinks.prescription.exception.ForbiddenException;
import com.medlinks.prescription.exception.ResourceNotFoundException;
import com.medlinks.prescription.exception.ServiceUnavailableException;
import com.medlinks.prescription.messaging.PrescriptionEventPublisher;
import com.medlinks.prescription.model.Prescription;
import com.medlinks.prescription.model.PrescriptionItem;
import com.medlinks.prescription.model.ValidationStatus;
import com.medlinks.prescription.repository.PrescriptionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import feign.FeignException;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;
    private final FileStorageService fileStorageService;
    private final MedicineVerificationService medicineVerificationService;
    private final PrescriptionEventPublisher prescriptionEventPublisher;
    private final ReservationClient reservationClient;

    public PrescriptionResponse createPrescription(Long patientId, PrescriptionCreateRequest request, MultipartFile file) {
        verifyAllMedicinesExist(request.getItems());
        String storedFilePath = fileStorageService.storeFile(file);

        Prescription prescription = Prescription.builder()
                .patientId(patientId)
                .doctorName(request.getDoctorName())
                .issueDate(request.getIssueDate())
                .items(request.getItems() != null ? request.getItems() : List.of())
                .documentPath(storedFilePath)
                .validationStatus(ValidationStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .build();

        Prescription saved = prescriptionRepository.save(prescription);
        log.info("Ordonnance créée avec succès. ID: {}, Patient: {}", saved.getId(), patientId);
        prescriptionEventPublisher.publishUploaded(saved);
        return mapToResponse(saved);
    }

    public PrescriptionResponse getPrescriptionById(String id, Long userId, String userRole) {
        Prescription prescription = findByIdOrThrow(id);
        checkAccess(prescription, userId, userRole);
        return mapToResponse(prescription);
    }

    public Page<PrescriptionResponse> listPrescriptions(Long userId, String userRole, ValidationStatus status, Pageable pageable) {
        Page<Prescription> page;
        if ("PATIENT".equalsIgnoreCase(userRole)) {
            if (status != null) {
                page = prescriptionRepository.findByPatientIdAndValidationStatus(userId, status, pageable);
            } else {
                page = prescriptionRepository.findByPatientId(userId, pageable);
            }
        } else if (!"ADMIN".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Un pharmacien ouvre les ordonnances depuis ses réservations");
        } else {
            if (status != null) {
                page = prescriptionRepository.findByValidationStatus(status, pageable);
            } else {
                page = prescriptionRepository.findAll(pageable);
            }
        }
        return page.map(this::mapToResponse);
    }

    public List<PrescriptionResponse> getPendingPrescriptions(String userRole) {
        return prescriptionRepository.findByValidationStatusOrderByCreatedAtAsc(ValidationStatus.PENDING)
                .stream()
                .filter(p -> "ADMIN".equalsIgnoreCase(userRole) || isLinkedToReservation(p.getId()))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public Resource getPrescriptionDocument(String id, Long userId, String userRole) {
        Prescription prescription = findByIdOrThrow(id);
        checkAccess(prescription, userId, userRole);
        return fileStorageService.loadFileAsResource(prescription.getDocumentPath());
    }

    public PrescriptionStatusResponse getPrescriptionStatus(String id) {
        Prescription prescription = findByIdOrThrow(id);
        return PrescriptionStatusResponse.builder()
                .id(prescription.getId())
                .patientId(prescription.getPatientId())
                .validationStatus(prescription.getValidationStatus())
                .items(prescription.getItems())
                .build();
    }

    public PrescriptionResponse updatePrescription(String id, Long userId, PrescriptionUpdateRequest request, MultipartFile file) {
        Prescription prescription = findByIdOrThrow(id);

        if (!userId.equals(prescription.getPatientId())) {
            throw new ForbiddenException("Vous n'êtes pas autorisé à modifier cette ordonnance");
        }

        if (prescription.getValidationStatus() != ValidationStatus.PENDING) {
            throw new ConflictException("Seules les ordonnances avec le statut PENDING peuvent être modifiées");
        }

        // le pharmacien doit lire le document avec lequel la réservation a été faite
        checkNotLinked(id);
        verifyAllMedicinesExist(request.getItems());

        prescription.setDoctorName(request.getDoctorName());
        prescription.setIssueDate(request.getIssueDate());
        if (request.getItems() != null) {
            prescription.setItems(request.getItems());
        }

        if (file != null && !file.isEmpty()) {
            fileStorageService.deleteFile(prescription.getDocumentPath());
            String newFilePath = fileStorageService.storeFile(file);
            prescription.setDocumentPath(newFilePath);
        }

        Prescription updated = prescriptionRepository.save(prescription);
        log.info("Ordonnance mise à jour avec succès. ID: {}", updated.getId());
        return mapToResponse(updated);
    }

    public void deletePrescription(String id, Long userId) {
        Prescription prescription = findByIdOrThrow(id);

        if (!userId.equals(prescription.getPatientId())) {
            throw new ForbiddenException("Vous n'êtes pas autorisé à supprimer cette ordonnance");
        }

        if (prescription.getValidationStatus() != ValidationStatus.PENDING) {
            throw new ConflictException("Seules les ordonnances avec le statut PENDING peuvent être supprimées");
        }

        checkNotLinked(id);
        fileStorageService.deleteFile(prescription.getDocumentPath());
        prescriptionRepository.delete(prescription);
        log.info("Ordonnance supprimée avec succès. ID: {}", id);
    }

    public PrescriptionResponse validatePrescription(String id, Long pharmacistId) {
        Prescription prescription = findByIdOrThrow(id);

        if (prescription.getValidationStatus() != ValidationStatus.PENDING) {
            throw new ConflictException("Seules les ordonnances avec le statut PENDING peuvent être validées");
        }

        prescription.setValidationStatus(ValidationStatus.VALIDATED);
        prescription.setVerifiedByPharmacistId(pharmacistId);
        prescription.setDecidedAt(LocalDateTime.now());

        Prescription validated = prescriptionRepository.save(prescription);
        log.info("Ordonnance validée avec succès. ID: {}, Pharmacien: {}", id, pharmacistId);
        prescriptionEventPublisher.publishValidated(validated);
        return mapToResponse(validated);
    }

    /** Réservation confirmée par le pharmacien : seule une ordonnance en attente change. */
    public void acceptFromReservation(String id) {
        prescriptionRepository.findById(id)
                .filter(p -> p.getValidationStatus() == ValidationStatus.PENDING)
                .ifPresent(p -> validatePrescription(id, null));
    }

    public PrescriptionResponse rejectPrescription(String id, Long pharmacistId, RejectRequest request) {
        Prescription prescription = findByIdOrThrow(id);

        if (prescription.getValidationStatus() != ValidationStatus.PENDING) {
            throw new ConflictException("Seules les ordonnances avec le statut PENDING peuvent être refusées");
        }

        if (request == null || request.getReason() == null || request.getReason().trim().isEmpty()) {
            throw new IllegalArgumentException("Le motif de refus est obligatoire");
        }

        prescription.setValidationStatus(ValidationStatus.REJECTED);
        prescription.setVerifiedByPharmacistId(pharmacistId);
        prescription.setRejectionReason(request.getReason().trim());
        prescription.setDecidedAt(LocalDateTime.now());

        Prescription rejected = prescriptionRepository.save(prescription);
        log.info("Ordonnance rejetée avec succès. ID: {}, Pharmacien: {}, Motif: {}", id, pharmacistId, request.getReason());
        prescriptionEventPublisher.publishRejected(rejected);
        return mapToResponse(rejected);
    }

    /**
     * Validate a single item (medicine line) of a prescription.
     * Called by a pharmacist who manages the pharmacy assigned to that item.
     */
    public PrescriptionResponse validateItem(String prescriptionId, Long medicineId, Long pharmacistId) {
        Prescription prescription = findByIdOrThrow(prescriptionId);

        prescription.getItems().stream()
                .filter(item -> item.getMedicineId().equals(medicineId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Médicament introuvable dans l'ordonnance: " + medicineId))
                .setItemStatus(ValidationStatus.VALIDATED);

        recalculateGlobalStatus(prescription);
        prescription.setVerifiedByPharmacistId(pharmacistId);
        Prescription saved = prescriptionRepository.save(prescription);
        log.info("Item {} validé dans ordonnance {}. Pharmacien: {}", medicineId, prescriptionId, pharmacistId);
        prescriptionEventPublisher.publishValidated(saved);
        return mapToResponse(saved);
    }

    /**
     * Reject a single item (medicine line) of a prescription.
     */
    public PrescriptionResponse rejectItem(String prescriptionId, Long medicineId, Long pharmacistId, RejectRequest request) {
        Prescription prescription = findByIdOrThrow(prescriptionId);

        if (request == null || request.getReason() == null || request.getReason().trim().isEmpty()) {
            throw new IllegalArgumentException("Le motif de refus est obligatoire");
        }

        prescription.getItems().stream()
                .filter(item -> item.getMedicineId().equals(medicineId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Médicament introuvable dans l'ordonnance: " + medicineId))
                .setItemStatus(ValidationStatus.REJECTED);

        prescription.setRejectionReason(request.getReason().trim());
        recalculateGlobalStatus(prescription);
        Prescription saved = prescriptionRepository.save(prescription);
        log.info("Item {} refusé dans ordonnance {}. Motif: {}", medicineId, prescriptionId, request.getReason());
        prescriptionEventPublisher.publishRejected(saved);
        return mapToResponse(saved);
    }

    /**
     * Change the pharmacy assigned to one medicine item — patient redirects to another pharmacy.
     * Resets that item's status back to PENDING.
     */
    public PrescriptionResponse changeItemPharmacy(String prescriptionId, Long medicineId, Long patientId, Long newPharmacyId) {
        Prescription prescription = findByIdOrThrow(prescriptionId);

        if (!patientId.equals(prescription.getPatientId())) {
            throw new ForbiddenException("Seul le patient propriétaire peut changer la pharmacie");
        }

        prescription.getItems().stream()
                .filter(item -> item.getMedicineId().equals(medicineId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Médicament introuvable dans l'ordonnance: " + medicineId))
                .setPharmacyId(newPharmacyId);

        // Reset item to PENDING so the new pharmacist can review it
        prescription.getItems().stream()
                .filter(item -> item.getMedicineId().equals(medicineId))
                .findFirst()
                .ifPresent(item -> item.setItemStatus(ValidationStatus.PENDING));

        recalculateGlobalStatus(prescription);
        Prescription saved = prescriptionRepository.save(prescription);
        log.info("Item {} redirigé vers pharmacie {} dans ordonnance {}", medicineId, newPharmacyId, prescriptionId);
        return mapToResponse(saved);
    }

    /**
     * Recalculate the global prescription status based on all item statuses.
     * - All VALIDATED → VALIDATED
     * - Any REJECTED → REJECTED
     * - Otherwise → PENDING
     */
    private void recalculateGlobalStatus(Prescription prescription) {
        List<ValidationStatus> statuses = prescription.getItems().stream()
                .map(item -> item.getItemStatus() != null ? item.getItemStatus() : ValidationStatus.PENDING)
                .toList();

        if (statuses.stream().allMatch(s -> s == ValidationStatus.VALIDATED)) {
            prescription.setValidationStatus(ValidationStatus.VALIDATED);
            prescription.setDecidedAt(LocalDateTime.now());
        } else if (statuses.stream().anyMatch(s -> s == ValidationStatus.REJECTED)) {
            prescription.setValidationStatus(ValidationStatus.REJECTED);
        } else {
            prescription.setValidationStatus(ValidationStatus.PENDING);
        }
    }

    private void verifyAllMedicinesExist(List<PrescriptionItem> items) {
        if (items == null) {
            return;
        }
        for (PrescriptionItem item : items) {
            medicineVerificationService.verifyMedicineExists(item.getMedicineId());
        }
    }

    private Prescription findByIdOrThrow(String id) {
        return prescriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ordonnance introuvable avec l'ID: " + id));
    }

    private void checkAccess(Prescription prescription, Long userId, String userRole) {
        if ("PATIENT".equalsIgnoreCase(userRole)) {
            if (!userId.equals(prescription.getPatientId())) {
                throw new ForbiddenException("Accès interdit : cette ordonnance appartient à un autre patient");
            }
        } else if ("PHARMACIST".equalsIgnoreCase(userRole)) {
            checkPharmacist(prescription.getId(), userRole);
        } else if (!"ADMIN".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Rôle insuffisant pour accéder à cette ordonnance");
        }
    }

    /** Un pharmacien n'agit que sur les ordonnances jointes aux réservations de sa pharmacie. */
    public void checkPharmacist(String prescriptionId, String userRole) {
        if (!"ADMIN".equalsIgnoreCase(userRole) && !isLinkedToReservation(prescriptionId)) {
            throw new ForbiddenException("Cette ordonnance n'est liée à aucune réservation de votre pharmacie");
        }
    }

    private void checkNotLinked(String prescriptionId) {
        if (isLinkedToReservation(prescriptionId)) {
            throw new ConflictException("Cette ordonnance est attachée à une réservation : elle ne peut plus être modifiée ni supprimée");
        }
    }

    private boolean isLinkedToReservation(String prescriptionId) {
        try {
            return !reservationClient.getByPrescription(prescriptionId).isEmpty();
        } catch (FeignException ex) {
            throw new ServiceUnavailableException("Le service des réservations est indisponible, réessayez plus tard", ex);
        }
    }

    public PrescriptionResponse mapToResponse(Prescription prescription) {
        return PrescriptionResponse.builder()
                .id(prescription.getId())
                .patientId(prescription.getPatientId())
                .doctorName(prescription.getDoctorName())
                .documentPath(prescription.getDocumentPath())
                .issueDate(prescription.getIssueDate())
                .validationStatus(prescription.getValidationStatus())
                .verifiedByPharmacistId(prescription.getVerifiedByPharmacistId())
                .rejectionReason(prescription.getRejectionReason())
                .createdAt(prescription.getCreatedAt())
                .decidedAt(prescription.getDecidedAt())
                .items(prescription.getItems())
                .build();
    }
}
