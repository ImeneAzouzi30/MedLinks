package org.example.medicineservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

/** Appel synchrone : l'adresse de pharmacy-service est trouvée par Eureka. */
@FeignClient(name = "pharmacy-service")
public interface PharmacyClient {

    @GetMapping("/api/pharmacies/disponibilites")
    List<PharmacieDisponible> disponibilites(@RequestParam("medicamentId") Long medicamentId);
}
