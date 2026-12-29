package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.exception.*;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.function.Supplier;

// lectures dans Pharmacy_service : 404 devient « introuvable », une panne devient 503
@Component
@RequiredArgsConstructor
public class PharmacieClient {
    private final PharmacyFeign pharmacies;

    public record Pharmacie(Long id, String statut, Boolean actif) {}
    public record Proprietaire(Long proprietaireId) {}
    public record Echeance(LocalDateTime date) {}
    public record Stock(Long medicamentId, int quantite) {}

    public Pharmacie pharmacie(Long id) {
        return lire(() -> pharmacies.pharmacie(id), "Pharmacie introuvable : " + id);
    }

    // compte du pharmacien, dans user_service
    public Long proprietaire(Long id) {
        return lire(() -> pharmacies.proprietaire(id), "Pharmacie introuvable : " + id).proprietaireId();
    }

    // fin du délai en ne comptant que les heures d'ouverture de la pharmacie
    public LocalDateTime echeance(Long id, Duration duree) {
        return lire(() -> pharmacies.echeance(id, duree.toString()), "Pharmacie introuvable : " + id).date();
    }

    public Stock stock(Long pharmacieId, Long medicamentId) {
        return lire(() -> pharmacies.stock(pharmacieId, medicamentId),
                "Cette pharmacie n'a pas le médicament : " + medicamentId);
    }

    private <T> T lire(Supplier<T> appel, String absent) {
        try {
            return appel.get();
        } catch (FeignException.NotFound e) {
            throw new NotFoundException(absent);
        } catch (FeignException e) {
            throw indisponible();
        }
    }

    private ServiceIndisponibleException indisponible() {
        return new ServiceIndisponibleException("Le service des pharmacies est indisponible, réessayez plus tard");
    }
}
