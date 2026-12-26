package tn.esprit.approvisionnement.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
@JsonIgnoreProperties(ignoreUnknown = true)
public record MedicineInfo(Long id, String name, String dosage, String form, String status) {}
