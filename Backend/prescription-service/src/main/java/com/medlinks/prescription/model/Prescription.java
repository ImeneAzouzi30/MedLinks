package com.medlinks.prescription.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "prescriptions")
@CompoundIndex(name = "validationStatus_createdAt_idx", def = "{'validationStatus': 1, 'createdAt': 1}")
public class Prescription {

    @Id
    private String id;

    @Indexed
    private Long patientId;

    private String doctorName;

    private String documentPath;

    private LocalDate issueDate;

    private ValidationStatus validationStatus;

    private Long verifiedByPharmacistId;

    private String rejectionReason;

    private LocalDateTime createdAt;

    private LocalDateTime decidedAt;

    @Version
    private Long version;

    @Builder.Default
    private List<PrescriptionItem> items = new ArrayList<>();
}
