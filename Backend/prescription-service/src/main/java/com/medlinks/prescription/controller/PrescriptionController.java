package com.medlinks.prescription.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medlinks.prescription.dto.*;
import com.medlinks.prescription.dto.ChangePharmacyRequest;
import com.medlinks.prescription.exception.ForbiddenException;
import com.medlinks.prescription.model.ValidationStatus;
import com.medlinks.prescription.service.PrescriptionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.beans.PropertyEditorSupport;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/prescriptions")
@RequiredArgsConstructor
@Tag(name = "Prescription Controller", description = "Endpoints de gestion du CRUD des ordonnances médicales")
public class PrescriptionController {

    private final PrescriptionService prescriptionService;
    private final ObjectMapper objectMapper;
    private final Validator validator;

    /** Swagger envoie un texte vide quand aucun fichier n'est choisi : c'est « pas de fichier ». */
    @InitBinder
    void emptyFile(WebDataBinder binder) {
        binder.registerCustomEditor(MultipartFile.class, new PropertyEditorSupport() {
            @Override
            public void setAsText(String text) {
                setValue(null);
            }
        });
    }

    @Operation(summary = "Créer une ordonnance (Rôle PATIENT)",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
                    content = @Content(mediaType = MediaType.MULTIPART_FORM_DATA_VALUE,
                            schema = @Schema(implementation = PrescriptionForm.class))))
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PrescriptionResponse> createPrescription(
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @Parameter(hidden = true) @ModelAttribute PrescriptionForm form) throws IOException {

        if (!"PATIENT".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul un PATIENT peut déposer une ordonnance");
        }

        PrescriptionCreateRequest request = form.getData() != null
                ? parseAndValidate(form.getData(), PrescriptionCreateRequest.class)
                : validate(new PrescriptionCreateRequest(form.getDoctorName(), parseDate(form.getIssueDate()), null));
        PrescriptionResponse response = prescriptionService.createPrescription(userId, request, form.getFile());
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @Operation(summary = "Lire une ordonnance par son ID (PATIENT propriétaire ou PHARMACIST)")
    @GetMapping("/{id}")
    public ResponseEntity<PrescriptionResponse> getPrescriptionById(
            @PathVariable String id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {

        PrescriptionResponse response = prescriptionService.getPrescriptionById(id, userId, userRole);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Lister les ordonnances (Paginé)")
    @GetMapping
    public ResponseEntity<Page<PrescriptionResponse>> listPrescriptions(
            @RequestParam(required = false) ValidationStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {

        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<PrescriptionResponse> result = prescriptionService.listPrescriptions(userId, userRole, status, pageRequest);
        return ResponseEntity.ok(result);
    }

    @Operation(summary = "Lister les ordonnances en attente de validation (Rôle PHARMACIST)")
    @GetMapping("/pending")
    public ResponseEntity<List<PrescriptionResponse>> getPendingPrescriptions(
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {

        if (!"PHARMACIST".equalsIgnoreCase(userRole) && !"ADMIN".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul un PHARMACIST peut consulter les ordonnances en attente");
        }

        return ResponseEntity.ok(prescriptionService.getPendingPrescriptions(userRole));
    }

    @Operation(summary = "Télécharger le document d'une ordonnance (PATIENT propriétaire ou PHARMACIST)")
    @GetMapping("/{id}/document")
    public ResponseEntity<Resource> getDocument(
            @PathVariable String id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {

        Resource resource = prescriptionService.getPrescriptionDocument(id, userId, userRole);

        String contentType = "application/octet-stream";
        try {
            String probeType = Files.probeContentType(Paths.get(resource.getFile().getAbsolutePath()));
            if (probeType != null) {
                contentType = probeType;
            }
        } catch (IOException ignored) {}

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }

    @Operation(summary = "Statut d'une ordonnance (Appel interne)")
    @GetMapping("/{id}/status")
    public ResponseEntity<PrescriptionStatusResponse> getStatus(@PathVariable String id) {
        return ResponseEntity.ok(prescriptionService.getPrescriptionStatus(id));
    }

    @Operation(summary = "Modifier une ordonnance PENDING (Rôle PATIENT propriétaire)",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(required = true,
                    content = @Content(mediaType = MediaType.MULTIPART_FORM_DATA_VALUE,
                            schema = @Schema(implementation = PrescriptionForm.class))))
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PrescriptionResponse> updatePrescription(
            @PathVariable String id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @Parameter(hidden = true) @ModelAttribute PrescriptionForm form) throws IOException {

        if (!"PATIENT".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul le patient propriétaire peut modifier son ordonnance");
        }

        PrescriptionUpdateRequest request = form.getData() != null
                ? parseAndValidate(form.getData(), PrescriptionUpdateRequest.class)
                : validate(new PrescriptionUpdateRequest(form.getDoctorName(), parseDate(form.getIssueDate()), null));
        PrescriptionResponse response = prescriptionService.updatePrescription(id, userId, request, form.getFile());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Supprimer une ordonnance PENDING (Rôle PATIENT propriétaire)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePrescription(
            @PathVariable String id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {

        if (!"PATIENT".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul le patient propriétaire peut supprimer son ordonnance");
        }

        prescriptionService.deletePrescription(id, userId);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Valider une ordonnance (Rôle PHARMACIST)")
    @PatchMapping("/{id}/validate")
    public ResponseEntity<PrescriptionResponse> validatePrescription(
            @PathVariable String id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {

        if (!"PHARMACIST".equalsIgnoreCase(userRole) && !"ADMIN".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul un PHARMACIST peut valider une ordonnance");
        }

        prescriptionService.checkPharmacist(id, userRole);
        PrescriptionResponse response = prescriptionService.validatePrescription(id, userId);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Refuser une ordonnance avec motif (Rôle PHARMACIST)")
    @PatchMapping("/{id}/reject")
    public ResponseEntity<PrescriptionResponse> rejectPrescription(
            @PathVariable String id,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestBody RejectRequest request) {

        if (!"PHARMACIST".equalsIgnoreCase(userRole) && !"ADMIN".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul un PHARMACIST peut refuser une ordonnance");
        }

        prescriptionService.checkPharmacist(id, userRole);
        PrescriptionResponse response = prescriptionService.rejectPrescription(id, userId, request);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Valider un médicament spécifique d'une ordonnance (Rôle PHARMACIST)")
    @PatchMapping("/{id}/items/{medicineId}/validate")
    public ResponseEntity<PrescriptionResponse> validateItem(
            @PathVariable String id,
            @PathVariable Long medicineId,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole) {

        if (!"PHARMACIST".equalsIgnoreCase(userRole) && !"ADMIN".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul un PHARMACIST peut valider un médicament");
        }
        prescriptionService.checkPharmacist(id, userRole);
        return ResponseEntity.ok(prescriptionService.validateItem(id, medicineId, userId));
    }

    @Operation(summary = "Refuser un médicament spécifique d'une ordonnance (Rôle PHARMACIST)")
    @PatchMapping("/{id}/items/{medicineId}/reject")
    public ResponseEntity<PrescriptionResponse> rejectItem(
            @PathVariable String id,
            @PathVariable Long medicineId,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestBody RejectRequest request) {

        if (!"PHARMACIST".equalsIgnoreCase(userRole) && !"ADMIN".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul un PHARMACIST peut refuser un médicament");
        }
        prescriptionService.checkPharmacist(id, userRole);
        return ResponseEntity.ok(prescriptionService.rejectItem(id, medicineId, userId, request));
    }

    @Operation(summary = "Changer la pharmacie d'un médicament (Rôle PATIENT propriétaire)")
    @PatchMapping("/{id}/items/{medicineId}/change-pharmacy")
    public ResponseEntity<PrescriptionResponse> changeItemPharmacy(
            @PathVariable String id,
            @PathVariable Long medicineId,
            @RequestAttribute("userId") Long userId,
            @RequestAttribute("userRole") String userRole,
            @RequestBody ChangePharmacyRequest request) {

        if (!"PATIENT".equalsIgnoreCase(userRole)) {
            throw new ForbiddenException("Seul le patient peut changer la pharmacie d'un médicament");
        }
        return ResponseEntity.ok(prescriptionService.changeItemPharmacy(id, medicineId, userId, request.getNewPharmacyId()));
    }

    private <T> T parseAndValidate(String json, Class<T> clazz) throws IOException {
        return validate(objectMapper.readValue(json, clazz));
    }

    private LocalDate parseDate(String date) {
        if (date == null || date.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(date.trim());
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("La date doit être au format AAAA-MM-JJ, par exemple 2026-12-20");
        }
    }

    private <T> T validate(T object) {
        Set<ConstraintViolation<T>> violations = validator.validate(object);
        if (!violations.isEmpty()) {
            String message = violations.stream()
                    .map(ConstraintViolation::getMessage)
                    .collect(Collectors.joining(", "));
            throw new IllegalArgumentException(message);
        }
        return object;
    }
}
