package com.medlinks.prescription.client;

import com.medlinks.prescription.config.FeignClientConfig;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.Map;

/** reservation_service ne renvoie que les réservations visibles par le compte connecté. */
@FeignClient(name = "reservation-service", configuration = FeignClientConfig.class)
public interface ReservationClient {

    @GetMapping("/api/reservations/ordonnances/{id}")
    List<Map<String, Object>> getByPrescription(@PathVariable("id") String prescriptionId);
}
