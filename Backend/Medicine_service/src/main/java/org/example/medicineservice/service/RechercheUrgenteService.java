package org.example.medicineservice.service;

import feign.FeignException;
import org.example.medicineservice.client.PharmacieDisponible;
import org.example.medicineservice.client.PharmacyClient;
import org.example.medicineservice.dto.RechercheUrgenteResponse;
import org.example.medicineservice.entity.Medicine;
import org.example.medicineservice.entity.MedicineStatus;
import org.example.medicineservice.exception.BadRequestException;
import org.example.medicineservice.exception.ResourceNotFoundException;
import org.example.medicineservice.exception.ServiceIndisponibleException;
import org.example.medicineservice.repository.MedicineAlternativeRepository;
import org.example.medicineservice.repository.MedicineRepository;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/** Trouve la pharmacie ouverte ou de garde la plus proche, avec repli sur les substituts. */
@Service
public class RechercheUrgenteService {

    private final MedicineRepository medicines;
    private final MedicineAlternativeRepository alternatives;
    private final PharmacyClient pharmacies;

    public RechercheUrgenteService(MedicineRepository medicines, MedicineAlternativeRepository alternatives,
                                   PharmacyClient pharmacies) {
        this.medicines = medicines;
        this.alternatives = alternatives;
        this.pharmacies = pharmacies;
    }

    // pas de @Transactional : aucune connexion à la base n'est gardée pendant l'appel à l'autre service
    public RechercheUrgenteResponse rechercher(Long id, double lat, double lng) {
        if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) {
            throw new BadRequestException("Position invalide");
        }
        Medicine demande = medicines.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Médicament introuvable : " + id));
        boolean retire = demande.getStatus() == MedicineStatus.DISCONTINUED;

        if (!retire) {
            Optional<RechercheUrgenteResponse.Pharmacie> trouvee = plusProche(demande.getId(), lat, lng);
            if (trouvee.isPresent()) {
                return reponse(id, "Médicament disponible", false, demande, trouvee.get());
            }
        }
        for (Medicine substitut : alternatives.findSubstitutsActifs(id)) {
            Optional<RechercheUrgenteResponse.Pharmacie> trouvee = plusProche(substitut.getId(), lat, lng);
            if (trouvee.isPresent()) {
                String message = retire ? "Médicament retiré : voici un substitut" : "Un substitut est disponible";
                return reponse(id, message, true, substitut, trouvee.get());
            }
        }
        String message = retire ? "Médicament retiré et aucun substitut disponible"
                : "Aucune pharmacie ouverte ou de garde ne l'a, ni un substitut";
        return new RechercheUrgenteResponse(id, message, false, null, null, false, null);
    }

    private Optional<RechercheUrgenteResponse.Pharmacie> plusProche(Long medicamentId, double lat, double lng) {
        List<PharmacieDisponible> liste;
        try {
            liste = pharmacies.disponibilites(medicamentId);
        } catch (FeignException e) {
            throw new ServiceIndisponibleException("Le service des pharmacies est indisponible, réessayez");
        }
        return liste.stream()
                .filter(PharmacieDisponible::ouverte)
                .map(p -> new RechercheUrgenteResponse.Pharmacie(p.pharmacieId(), p.nom(), p.adresse(), p.ville(),
                        p.telephone(), distanceKm(lat, lng, p.latitude(), p.longitude()), p.gardeActive()))
                .min(Comparator.comparing(RechercheUrgenteResponse.Pharmacie::distanceKm,
                        Comparator.nullsLast(Comparator.naturalOrder())));
    }

    private static RechercheUrgenteResponse reponse(Long demandeId, String message, boolean substitut,
                                                    Medicine m, RechercheUrgenteResponse.Pharmacie p) {
        return new RechercheUrgenteResponse(demandeId, message, substitut, m.getId(),
                m.getName() + " " + m.getDosage(), m.isPrescriptionRequired(), p);
    }

    /** Distance à vol d'oiseau (formule de Haversine), arrondie à 10 m. */
    static Double distanceKm(double lat1, double lng1, Double lat2, Double lng2) {
        if (lat2 == null || lng2 == null) return null;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return Math.round(6371 * 2 * Math.asin(Math.sqrt(a)) * 100) / 100.0;
    }
}
