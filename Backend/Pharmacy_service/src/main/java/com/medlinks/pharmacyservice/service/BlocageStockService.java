package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.event.ReservationEvent;
import com.medlinks.pharmacyservice.event.StockEvent;
import com.medlinks.pharmacyservice.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BlocageStockService {
    public static final String RESERVE = "StockReserved";
    public static final String REFUSE = "StockRefused";
    public static final String LIBERE = "StockReleased";
    public static final String REMIS = "StockCollected";

    private final BlocageStockRepository blocageRepo;
    private final StockRepository stockRepo;

    @Transactional
    public StockEvent traiter(ReservationEvent e) {
        if (e.codeReservation() == null || e.pharmacieId() == null || e.medicamentId() == null || e.quantite() < 1)
            throw new IllegalArgumentException("Événement de réservation incomplet : " + e);
        BlocageStock b = blocageRepo.findById(e.codeReservation()).orElse(null);
        String type = switch (String.valueOf(e.type())) {
            case "ReservationCreated" -> bloquer(b, e);
            case "ReservationRejected", "ReservationCancelled", "ReservationExpired" -> liberer(b, e);
            case "ReservationCollected" -> remettre(b, e);
            default -> throw new IllegalArgumentException("Type d'événement inconnu : " + e.type());
        };
        return new StockEvent(type, e.codeReservation(), e.pharmacieId(), e.medicamentId(), e.quantite());
    }

    private String bloquer(BlocageStock b, ReservationEvent e) {
        if (b == null) {
            Stock s = stockRepo.verrouiller(e.pharmacieId(), e.medicamentId()).orElse(null);
            boolean suffisant = s != null && s.getQuantite() >= e.quantite();
            if (suffisant) s.setQuantite(s.getQuantite() - e.quantite());
            b = enregistrer(e, suffisant ? StatutBlocage.BLOQUE : StatutBlocage.REFUSE);
        }
        // message déjà traité : on renvoie la même réponse sans toucher au stock
        return switch (b.getStatut()) {
            case BLOQUE, REMIS -> RESERVE;
            case REFUSE -> REFUSE;
            case LIBERE -> LIBERE;
        };
    }

    private String liberer(BlocageStock b, ReservationEvent e) {
        if (b == null) {
            // libération arrivée avant la création : la création sera ignorée
            enregistrer(e, StatutBlocage.LIBERE);
        } else if (b.getStatut() == StatutBlocage.BLOQUE) {
            // quantité lue dans le blocage, pas dans le message ; stock supprimé entre-temps : rien à rendre
            int quantite = b.getQuantite();
            stockRepo.verrouiller(b.getPharmacieId(), b.getMedicamentId())
                    .ifPresent(s -> s.setQuantite(s.getQuantite() + quantite));
            b.setStatut(StatutBlocage.LIBERE);
        }
        return LIBERE;
    }

    // le stock a déjà été diminué au blocage : les boîtes ne sont simplement plus mises de côté
    private String remettre(BlocageStock b, ReservationEvent e) {
        if (b == null) enregistrer(e, StatutBlocage.REMIS);
        else if (b.getStatut() == StatutBlocage.BLOQUE) b.setStatut(StatutBlocage.REMIS);
        return REMIS;
    }

    private BlocageStock enregistrer(ReservationEvent e, StatutBlocage statut) {
        BlocageStock b = new BlocageStock();
        b.setCodeReservation(e.codeReservation());
        b.setPharmacieId(e.pharmacieId());
        b.setMedicamentId(e.medicamentId());
        b.setQuantite(e.quantite());
        b.setStatut(statut);
        return blocageRepo.save(b);
    }
}
