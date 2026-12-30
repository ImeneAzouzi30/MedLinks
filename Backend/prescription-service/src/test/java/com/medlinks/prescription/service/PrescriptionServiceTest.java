package com.medlinks.prescription.service;

import com.medlinks.prescription.client.ReservationClient;
import com.medlinks.prescription.dto.MedicineDto;
import com.medlinks.prescription.dto.PrescriptionCreateRequest;
import com.medlinks.prescription.dto.PrescriptionResponse;
import com.medlinks.prescription.dto.RejectRequest;
import com.medlinks.prescription.exception.ConflictException;
import com.medlinks.prescription.exception.ForbiddenException;
import com.medlinks.prescription.exception.ResourceNotFoundException;
import com.medlinks.prescription.messaging.PrescriptionEventPublisher;
import com.medlinks.prescription.model.Prescription;
import com.medlinks.prescription.model.PrescriptionItem;
import com.medlinks.prescription.model.ValidationStatus;
import com.medlinks.prescription.repository.PrescriptionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PrescriptionServiceTest {

    @Mock
    private PrescriptionRepository prescriptionRepository;

    @Mock
    private FileStorageService fileStorageService;

    @Mock
    private MedicineVerificationService medicineVerificationService;

    @Mock
    private PrescriptionEventPublisher prescriptionEventPublisher;

    @Mock
    private ReservationClient reservationClient;

    @InjectMocks
    private PrescriptionService prescriptionService;

    private Prescription samplePrescription;

    @BeforeEach
    void setUp() {
        samplePrescription = Prescription.builder()
                .id("presc-123")
                .patientId(1L)
                .doctorName("Dr. Dupont")
                .issueDate(LocalDate.now().minusDays(1))
                .documentPath("./uploads/sample.pdf")
                .validationStatus(ValidationStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .items(List.of(new PrescriptionItem(10L, 2, 7, null, ValidationStatus.PENDING)))
                .build();
    }

    @Test
    void testCreatePrescription_Success() {
        MockMultipartFile file = new MockMultipartFile("file", "ordonnance.pdf", "application/pdf", "content".getBytes());
        PrescriptionCreateRequest request = PrescriptionCreateRequest.builder()
                .doctorName("Dr. Dupont")
                .issueDate(LocalDate.now().minusDays(1))
                .items(List.of(new PrescriptionItem(10L, 2, 7, null, ValidationStatus.PENDING)))
                .build();

        when(medicineVerificationService.verifyMedicineExists(10L)).thenReturn(new MedicineDto(10L, "Doliprane", true));
        when(fileStorageService.storeFile(file)).thenReturn("./uploads/test.pdf");
        when(prescriptionRepository.save(any(Prescription.class))).thenReturn(samplePrescription);

        PrescriptionResponse response = prescriptionService.createPrescription(1L, request, file);

        assertNotNull(response);
        assertEquals("presc-123", response.getId());
        assertEquals(ValidationStatus.PENDING, response.getValidationStatus());
        verify(medicineVerificationService, times(1)).verifyMedicineExists(10L);
        verify(prescriptionRepository, times(1)).save(any(Prescription.class));
        verify(prescriptionEventPublisher, times(1)).publishUploaded(samplePrescription);
    }

    @Test
    void testCreatePrescription_ThrowsNotFound_WhenMedicineUnknown() {
        MockMultipartFile file = new MockMultipartFile("file", "ordonnance.pdf", "application/pdf", "content".getBytes());
        PrescriptionCreateRequest request = PrescriptionCreateRequest.builder()
                .doctorName("Dr. Dupont")
                .issueDate(LocalDate.now().minusDays(1))
                .items(List.of(new PrescriptionItem(9999L, 2, 7, null, ValidationStatus.PENDING)))
                .build();

        when(medicineVerificationService.verifyMedicineExists(9999L))
                .thenThrow(new ResourceNotFoundException("Médicament introuvable dans medicine-service avec l'ID: 9999"));

        assertThrows(ResourceNotFoundException.class, () ->
                prescriptionService.createPrescription(1L, request, file)
        );
        verify(fileStorageService, never()).storeFile(any());
        verify(prescriptionRepository, never()).save(any());
        verify(prescriptionEventPublisher, never()).publishUploaded(any());
    }

    @Test
    void testValidatePrescription_Success_PublishesEvent() {
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));
        when(prescriptionRepository.save(any(Prescription.class))).thenAnswer(inv -> inv.getArgument(0));

        PrescriptionResponse response = prescriptionService.validatePrescription("presc-123", 2L);

        assertEquals(ValidationStatus.VALIDATED, response.getValidationStatus());
        assertEquals(2L, response.getVerifiedByPharmacistId());
        verify(prescriptionEventPublisher, times(1)).publishValidated(any(Prescription.class));
    }

    @Test
    void confirmedReservationAcceptsAPendingPrescriptionOnce() {
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));
        when(prescriptionRepository.save(any(Prescription.class))).thenAnswer(inv -> inv.getArgument(0));
        prescriptionService.acceptFromReservation("presc-123");
        prescriptionService.acceptFromReservation("presc-123");
        assertEquals(ValidationStatus.VALIDATED, samplePrescription.getValidationStatus());
        verify(prescriptionRepository, times(1)).save(any());
    }

    @Test
    void confirmedReservationIgnoresRejectedOrMissingPrescription() {
        samplePrescription.setValidationStatus(ValidationStatus.REJECTED);
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));
        prescriptionService.acceptFromReservation("presc-123");
        prescriptionService.acceptFromReservation("absente");
        assertEquals(ValidationStatus.REJECTED, samplePrescription.getValidationStatus());
        verify(prescriptionRepository, never()).save(any());
    }

    @Test
    void testValidatePrescription_ThrowsConflict_WhenNotPending() {
        samplePrescription.setValidationStatus(ValidationStatus.VALIDATED);
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));

        assertThrows(ConflictException.class, () ->
                prescriptionService.validatePrescription("presc-123", 2L)
        );
        verify(prescriptionEventPublisher, never()).publishValidated(any());
    }

    @Test
    void testRejectPrescription_ThrowsBadRequest_WhenReasonBlank() {
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));

        RejectRequest blankRequest = new RejectRequest("   ");
        assertThrows(IllegalArgumentException.class, () ->
                prescriptionService.rejectPrescription("presc-123", 2L, blankRequest)
        );
        verify(prescriptionEventPublisher, never()).publishRejected(any());
    }

    @Test
    void testRejectPrescription_Success_PublishesEvent() {
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));
        when(prescriptionRepository.save(any(Prescription.class))).thenAnswer(inv -> inv.getArgument(0));

        PrescriptionResponse response = prescriptionService.rejectPrescription("presc-123", 2L, new RejectRequest("Illisible"));

        assertEquals(ValidationStatus.REJECTED, response.getValidationStatus());
        assertEquals("Illisible", response.getRejectionReason());
        verify(prescriptionEventPublisher, times(1)).publishRejected(any(Prescription.class));
    }

    @Test
    void testDeletePrescription_ThrowsConflict_WhenLinkedToReservation() {
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));
        when(reservationClient.getByPrescription("presc-123")).thenReturn(List.of(Map.of("statut", "RETIREE")));

        assertThrows(ConflictException.class, () -> prescriptionService.deletePrescription("presc-123", 1L));
        verify(prescriptionRepository, never()).delete(any());
        verify(fileStorageService, never()).deleteFile(any());
    }

    @Test
    void testPharmacist_ReadsOnlyPrescriptionsOfItsReservations() {
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));
        when(reservationClient.getByPrescription("presc-123")).thenReturn(List.of());
        assertThrows(ForbiddenException.class, () -> prescriptionService.getPrescriptionDocument("presc-123", 2L, "PHARMACIST"));

        when(reservationClient.getByPrescription("presc-123")).thenReturn(List.of(Map.of("statut", "EN_ATTENTE")));
        assertEquals("presc-123", prescriptionService.getPrescriptionById("presc-123", 2L, "PHARMACIST").getId());
    }

    @Test
    void testDeletePrescription_ThrowsConflict_WhenNotPending() {
        samplePrescription.setValidationStatus(ValidationStatus.VALIDATED);
        when(prescriptionRepository.findById("presc-123")).thenReturn(Optional.of(samplePrescription));

        assertThrows(ConflictException.class, () ->
                prescriptionService.deletePrescription("presc-123", 1L)
        );
    }
}
