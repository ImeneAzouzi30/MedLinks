package com.medlinks.prescription.messaging;

import com.medlinks.prescription.model.ValidationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescriptionEvent {

    private UUID eventId;
    private LocalDateTime occurredAt;
    private String prescriptionId;
    private Long patientId;
    private ValidationStatus validationStatus;
    private List<EventItem> items;
    private Long pharmacistId;
    private String reason;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EventItem {
        private Long medicineId;
        private Integer prescribedQuantity;
    }
}
