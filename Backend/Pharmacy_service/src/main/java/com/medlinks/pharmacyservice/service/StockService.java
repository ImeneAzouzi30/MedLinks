package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.exception.*;
import com.medlinks.pharmacyservice.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StockService {
    private final StockRepository stockRepo;
    private final PharmacieService pharmacieService;

    public List<StockResponse> lister(Long pharmacieId, Boolean alerte) {
        pharmacieService.trouver(pharmacieId);
        return stockRepo.findByPharmacieId(pharmacieId).stream()
                .filter(s -> alerte == null || (s.getQuantite() < s.getSeuilCritique()) == alerte)
                .map(this::toResponse).toList();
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

    public void supprimer(Long pharmacieId, Long medicamentId) {
        stockRepo.delete(trouver(pharmacieId, medicamentId));
    }

    private Stock trouver(Long pharmacieId, Long medicamentId) {
        pharmacieService.trouver(pharmacieId);
        return stockRepo.findByPharmacieIdAndMedicamentId(pharmacieId, medicamentId)
                .orElseThrow(() -> absent(medicamentId));
    }

    private NotFoundException absent(Long medicamentId) {
        return new NotFoundException("Médicament absent du stock : " + medicamentId);
    }

    private StockResponse toResponse(Stock s) {
        return new StockResponse(s.getId(), s.getPharmacie().getId(), s.getMedicamentId(),
                s.getQuantite(), s.getSeuilCritique(),
                s.getQuantite() < s.getSeuilCritique(), s.getDateMiseAJour());
    }
}