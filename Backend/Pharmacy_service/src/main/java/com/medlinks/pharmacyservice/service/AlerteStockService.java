package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.exception.NotFoundException;
import com.medlinks.pharmacyservice.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AlerteStockService {
    private final AlerteStockRepository repo;
    private final StockRepository stockRepo;
    private final Clock horloge;

    // une seule alerte en attente par client et par médicament
    public AlerteStockResponse creer(Long userId, AlerteStockRequest r) {
        return toResponse(repo.findFirstByUserIdAndMedicamentIdAndDateDisponibleIsNull(userId, r.medicamentId())
                .orElseGet(() -> {
                    AlerteStock a = new AlerteStock();
                    a.setUserId(userId);
                    a.setMedicamentId(r.medicamentId());
                    a.setDateCreation(LocalDateTime.now(horloge));
                    return repo.save(a);
                }));
    }

    public List<AlerteStockResponse> lister(Long userId) {
        return repo.findTop100ByUserIdOrderByIdDesc(userId).stream().map(this::toResponse).toList();
    }

    // aide le pharmacien à choisir ses commandes
    public List<DemandeStockResponse> demandes() { return repo.compterDemandes(); }

    public AlerteStockResponse lire(Long id) {
        AlerteStock a = trouver(id);
        a.setLue(true);
        return toResponse(repo.save(a));
    }

    public void annuler(Long id) { repo.delete(trouver(id)); }

    // vérification régulière : le stock peut revenir par une livraison, une réservation annulée ou expirée,
    // ou une pharmacie validée ou réactivée
    @Scheduled(initialDelayString = "${alerte.stock.intervalle}", fixedDelayString = "${alerte.stock.intervalle}")
    public void annoncerLesRetours() {
        for (Long medicamentId : repo.medicamentsAttendus()) {
            List<Stock> disponibles = stockRepo.trouverDisponibles(medicamentId, StatutPharmacie.VALIDEE);
            if (disponibles.isEmpty()) continue;
            List<AlerteStock> alertes = repo.findByMedicamentIdAndDateDisponibleIsNull(medicamentId);
            for (AlerteStock a : alertes) {
                a.setDateDisponible(LocalDateTime.now(horloge));
                a.setPharmacieNom(disponibles.get(0).getPharmacie().getNom());
            }
            repo.saveAll(alertes);
        }
    }

    private AlerteStock trouver(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Alerte introuvable : " + id));
    }

    private AlerteStockResponse toResponse(AlerteStock a) {
        return new AlerteStockResponse(a.getId(), a.getMedicamentId(), a.getDateCreation(),
                a.getDateDisponible(), a.getPharmacieNom(), a.isLue());
    }
}
