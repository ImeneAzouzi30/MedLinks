package com.medlinks.reservationservice.service;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

/** Appels vers Pharmacy_service, trouvé dans Eureka par son nom ; ces lectures sont publiques. */
@FeignClient(name = "pharmacy-service")
public interface PharmacyFeign {
    @GetMapping("/api/pharmacies/{id}")
    PharmacieClient.Pharmacie pharmacie(@PathVariable("id") Long id);

    @GetMapping("/api/pharmacies/{id}")
    PharmacieClient.Proprietaire proprietaire(@PathVariable("id") Long id);

    @GetMapping("/api/pharmacies/{id}/echeance")
    PharmacieClient.Echeance echeance(@PathVariable("id") Long id, @RequestParam("duree") String duree);

    @GetMapping("/api/pharmacies/{id}/stocks/{medicamentId}")
    PharmacieClient.Stock stock(@PathVariable("id") Long id, @PathVariable("medicamentId") Long medicamentId);
}
