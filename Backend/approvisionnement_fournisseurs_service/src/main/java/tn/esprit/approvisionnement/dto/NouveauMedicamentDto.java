package tn.esprit.approvisionnement.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class NouveauMedicamentDto {
    @NotBlank
    private String principeActif;
    private String identifiantNational;
    private String laboratoire;
    private String categorie;
    private boolean ordonnanceObligatoire;
    private String description;
    @NotBlank private String nom;
    @NotBlank private String dosage;
    @NotBlank private String forme;
}