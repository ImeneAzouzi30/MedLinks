package com.medlinks.reservationservice.service;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import java.util.Map;

/** Appels vers prescription-service, trouvé dans Eureka par son nom. */
@FeignClient(name = "prescription-service")
public interface PrescriptionFeign {
    @GetMapping("/api/prescriptions/{id}")
    Map<String, Object> ordonnance(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String jeton,
                                   @RequestHeader("X-User-Id") Long userId,
                                   @RequestHeader("X-User-Role") String role,
                                   @PathVariable("id") String id);
}
