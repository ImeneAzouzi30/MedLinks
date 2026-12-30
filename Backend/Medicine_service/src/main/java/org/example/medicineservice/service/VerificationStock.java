package org.example.medicineservice.service;

import feign.FeignException;
import org.example.medicineservice.client.PharmacyClient;
import org.example.medicineservice.exception.ConflictException;
import org.example.medicineservice.exception.ServiceIndisponibleException;
import org.springframework.stereotype.Component;

/** Demande à pharmacy-service si un médicament est encore en stock avant de le supprimer. */
@Component
public class VerificationStock {

    private final PharmacyClient pharmacies;

    public VerificationStock(PharmacyClient pharmacies) {
        this.pharmacies = pharmacies;
    }

    public void exigerAucunStock(Long medicamentId) {
        int nombre;
        try {
            nombre = pharmacies.pharmaciesEnStock(medicamentId).size();
        } catch (FeignException e) {
            // sans réponse, on ne supprime pas : le stock est inconnu
            throw new ServiceIndisponibleException("Impossible de vérifier le stock des pharmacies, réessayez plus tard");
        }
        if (nombre > 0) {
            throw new ConflictException("Suppression impossible : " + nombre
                    + (nombre == 1 ? " pharmacie a" : " pharmacies ont") + " encore ce médicament en stock");
        }
    }
}
