package com.medlinks.reservationservice.service;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ReservationTache {
    private final ReservationService service;

    @Scheduled(initialDelayString = "${reservation.tache.intervalle}", fixedDelayString = "${reservation.tache.intervalle}")
    public void executer() {
        service.expirer();
        service.expirerNonRetirees();
        service.annulerPharmaciesRetirees();
        service.relancer();
    }
}
