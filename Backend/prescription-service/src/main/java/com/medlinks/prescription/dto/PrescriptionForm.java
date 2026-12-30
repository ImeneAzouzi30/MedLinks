package com.medlinks.prescription.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import org.springframework.web.multipart.MultipartFile;

/** Les champs du formulaire « Votre ordonnance » du site. */
@Data
public class PrescriptionForm {

    @Schema(description = "Nom du médecin", example = "Ben Ali", requiredMode = Schema.RequiredMode.REQUIRED)
    private String doctorName;

    @Schema(description = "Date de l'ordonnance (AAAA-MM-JJ)", example = "2026-12-20", format = "date",
            requiredMode = Schema.RequiredMode.REQUIRED)
    private String issueDate;

    @Schema(description = "Photo ou PDF, 5 Mo au plus (obligatoire à l'ajout, facultatif à la modification)",
            type = "string", format = "binary")
    private MultipartFile file;

    /** Les mêmes informations en JSON : c'est ce que le site envoie. */
    @Schema(hidden = true)
    private String data;
}
