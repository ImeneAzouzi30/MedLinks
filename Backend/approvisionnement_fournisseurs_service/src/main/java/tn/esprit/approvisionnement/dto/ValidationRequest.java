package tn.esprit.approvisionnement.dto;
import jakarta.validation.constraints.NotNull;

public record ValidationRequest(@NotNull Boolean approuve, String motif) {}