package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.exception.*;
import com.medlinks.pharmacyservice.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StockService {
    private final StockRepository stockRepo;
    private final BlocageStockRepository blocageRepo;
    private final PharmacieService pharmacieService;

    public List<StockResponse> lister(Long pharmacieId, Boolean alerte) {
        pharmacieService.trouver(pharmacieId);
        Map<Long, Long> reserves = reserves(pharmacieId);
        return stockRepo.findByPharmacieId(pharmacieId).stream()
                .filter(s -> alerte == null || (s.getQuantite() < s.getSeuilCritique()) == alerte)
                .map(s -> toResponse(s, reserves)).toList();
    }

    public StockResponse get(Long pharmacieId, Long medicamentId) {
        return toResponse(trouver(pharmacieId, medicamentId));
    }

    public StockResponse ajouter(Long pharmacieId, StockRequest r) {
        Pharmacie p = pharmacieService.trouver(pharmacieId);
        if (stockRepo.existsByPharmacieIdAndMedicamentId(pharmacieId, r.medicamentId()))
            throw new ConflictException("Ce médicament est déjà dans le stock");
        Stock s = new Stock();
        s.setPharmacie(p);
        s.setMedicamentId(r.medicamentId());
        s.setQuantite(r.quantite());
        s.setSeuilCritique(r.seuilCritique());
        return toResponse(stockRepo.save(s));
    }

    @Transactional
    public StockResponse modifier(Long pharmacieId, Long medicamentId, StockUpdateRequest r) {
        pharmacieService.trouver(pharmacieId);
        Stock s = stockRepo.verrouiller(pharmacieId, medicamentId).orElseThrow(() -> absent(medicamentId));
        if (r.quantite() != null) s.setQuantite(r.quantite());
        if (r.seuilCritique() != null) s.setSeuilCritique(r.seuilCritique());
        return toResponse(stockRepo.save(s));
    }

    // retiré du stock, le médicament ne pourrait plus récupérer les boîtes d'une réservation annulée
    @Transactional
    public void supprimer(Long pharmacieId, Long medicamentId) {
        pharmacieService.trouver(pharmacieId);
        Stock s = stockRepo.verrouiller(pharmacieId, medicamentId).orElseThrow(() -> absent(medicamentId));
        long reservees = reserves(pharmacieId).getOrDefault(medicamentId, 0L);
        if (reservees > 0)
            throw new ConflictException("Ce médicament est encore réservé par des clients (quantité mise de côté : "
                    + reservees + "). Terminez ces réservations, ou mettez la quantité à 0");
        stockRepo.delete(s);
    }

    private Stock trouver(Long pharmacieId, Long medicamentId) {
        pharmacieService.trouver(pharmacieId);
        return stockRepo.findByPharmacieIdAndMedicamentId(pharmacieId, medicamentId)
                .orElseThrow(() -> absent(medicamentId));
    }

    private NotFoundException absent(Long medicamentId) {
        return new NotFoundException("Médicament absent du stock : " + medicamentId);
    }

    private Map<Long, Long> reserves(Long pharmacieId) {
        return blocageRepo.reserves(pharmacieId).stream()
                .collect(Collectors.toMap(StockReserve::medicamentId, StockReserve::quantite));
    }

    private StockResponse toResponse(Stock s) { return toResponse(s, reserves(s.getPharmacie().getId())); }

    private StockResponse toResponse(Stock s, Map<Long, Long> reserves) {
        return new StockResponse(s.getId(), s.getPharmacie().getId(), s.getMedicamentId(),
                s.getQuantite(), reserves.getOrDefault(s.getMedicamentId(), 0L), s.getSeuilCritique(),
                s.getQuantite() < s.getSeuilCritique(), s.getDateMiseAJour());
    }
}