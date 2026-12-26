package com.medlinks.prescription.dto;

import com.medlinks.prescription.model.PrescriptionItem;
import com.medlinks.prescription.model.ValidationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescriptionResponse {

    private String id;
    private Long patientId;
    private String doctorName;
    private String documentPath;
    private LocalDate issueDate;
    private ValidationStatus validationStatus;
    private Long verifiedByPharmacistId;
    private String rejectionReason;
    private LocalDateTime createdAt;
    private LocalDateTime decidedAt;
    private List<PrescriptionItem> items;
}
