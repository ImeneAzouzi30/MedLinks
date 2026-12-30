package com.medlinks.prescription.messaging;

import com.medlinks.prescription.config.RabbitMQConfig;
import com.medlinks.prescription.service.PrescriptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/** Le pharmacien a confirmé la réservation : l'ordonnance jointe est acceptée. */
@Slf4j
@Component
@RequiredArgsConstructor
public class ReservationListener {

    private final PrescriptionService prescriptionService;

    @RabbitListener(queues = RabbitMQConfig.CONFIRMED_QUEUE)
    public void reservationConfirmee(OrdonnanceConfirmeeEvent event) {
        log.info("Réservation {} confirmée, ordonnance {}", event.codeReservation(), event.ordonnanceId());
        prescriptionService.acceptFromReservation(event.ordonnanceId());
    }
}
