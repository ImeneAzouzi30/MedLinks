package tn.esprit.approvisionnement.dto;
import jakarta.validation.constraints.NotNull;
import tn.esprit.approvisionnement.entity.StatutOffre;

public record StatutRequest(@NotNull StatutOffre statut) {}