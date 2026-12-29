package com.medlinks.reservationservice.service;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** Appels vers Medicine_service, trouvé dans Eureka par son nom ; ces lectures sont publiques. */
@FeignClient(name = "medicine-service")
public interface MedicineFeign {
    record Medicament(Boolean prescriptionRequired) {}

    @GetMapping("/api/medicines/{id}")
    Medicament medicament(@PathVariable("id") Long id);
}
