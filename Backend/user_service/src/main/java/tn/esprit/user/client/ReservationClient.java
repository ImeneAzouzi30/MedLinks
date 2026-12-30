package tn.esprit.user.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import java.util.List;

@FeignClient(name = "reservation-service")
public interface ReservationClient {

    @GetMapping("/api/reservations")
    List<ReservationDto> reservationsDe(@RequestParam("userId") Long userId);

    record ReservationDto(Long id, String statut) {}
}