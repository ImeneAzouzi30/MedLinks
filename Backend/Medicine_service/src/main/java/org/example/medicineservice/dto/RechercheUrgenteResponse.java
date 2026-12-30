package org.example.medicineservice.dto;

public record RechercheUrgenteResponse(
        Long medicamentDemandeId,
        String message,
        boolean substitut,
        Long medicamentId,
        String medicament,
        boolean ordonnanceRequise,
        Pharmacie pharmacie
) {
    public record Pharmacie(Long id, String nom, String adresse, String ville, String telephone,
                            Double distanceKm, boolean deGarde) {
    }
}
