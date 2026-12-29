package com.medlinks.reservationservice.consumer;

import com.medlinks.reservationservice.config.MedlinksRabbitConfig;
import com.medlinks.reservationservice.dto.OffreReservationEvent;
import com.medlinks.reservationservice.repository.ReservationOffreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/** Le stock ne suffisait plus : la réservation est marquée refusée. */
@Component
@RequiredArgsConstructor
public class OffreRefusConsumer {
    private final ReservationOffreRepository reservations;

    @RabbitListener(queues = MedlinksRabbitConfig.FILE_REFUS)
    public void recevoir(OffreReservationEvent e) {
        System.out.println("NOTIFICATION : réservation refusée, stock insuffisant (" + e.medicamentNom() + ")");
        reservations.findByReference(e.reference()).ifPresent(r -> {
            r.setRefusee(true);
            reservations.save(r);
        });
    }
}