package com.medlinks.prescription.dto;

import com.medlinks.prescription.model.PrescriptionItem;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescriptionUpdateRequest {

    @NotBlank(message = "Le nom du médecin (doctorName) est obligatoire")
    private String doctorName;

    @NotNull(message = "La date d'émission (issueDate) est obligatoire")
    @PastOrPresent(message = "La date d'émission ne peut pas être dans le futur")
    private LocalDate issueDate;

    /** Absent : les médicaments déjà enregistrés sont gardés. */
    @Size(min = 1, message = "L'ordonnance doit comporter au moins une ligne de médicament (items)")
    @Valid
    private List<PrescriptionItem> items;
}
