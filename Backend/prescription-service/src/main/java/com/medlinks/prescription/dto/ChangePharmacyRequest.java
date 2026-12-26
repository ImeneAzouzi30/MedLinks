package com.medlinks.prescription.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChangePharmacyRequest {

    @NotNull(message = "newPharmacyId est obligatoire")
    @Positive(message = "newPharmacyId doit être strictement positif")
    private Long newPharmacyId;
}
