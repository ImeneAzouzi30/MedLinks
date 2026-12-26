package com.medlinks.prescription.dto;

import com.medlinks.prescription.model.PrescriptionItem;
import com.medlinks.prescription.model.ValidationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescriptionStatusResponse {

    private String id;
    private Long patientId;
    private ValidationStatus validationStatus;
    private List<PrescriptionItem> items;
}
