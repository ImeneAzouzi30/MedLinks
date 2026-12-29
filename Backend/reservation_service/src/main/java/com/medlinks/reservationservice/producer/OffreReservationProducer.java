package com.medlinks.reservationservice.producer;

import com.medlinks.reservationservice.config.MedlinksRabbitConfig;
import com.medlinks.reservationservice.dto.OffreReservationEvent;
import com.medlinks.reservationservice.entity.ReservationOffre;
import com.medlinks.reservationservice.repository.ReservationOffreRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class OffreReservationProducer {
    private final RabbitTemplate rabbit;
    private final ReservationOffreRepository reservations;

    public void publier(ReservationOffre r) {
        String type = r.isAnnulee() ? "ReservationExpired" : "ReservationConfirmed";
        String cle = r.isAnnulee() ? "reservation.expired" : "reservation.confirmed";
        try {
            rabbit.convertAndSend(MedlinksRabbitConfig.EXCHANGE, cle, new OffreReservationEvent(
                    type, r.getReference(), r.getOffreId(), r.getQuantite(), r.getCompte(), r.getMedicamentNom()));
            System.out.println("Message envoyé à RabbitMQ : " + type + " " + r.getReference());
            // requête directe : ne pas écraser la réponse qui peut déjà être arrivée
            reservations.marquerEnvoye(r.getId());
        } catch (AmqpException e) {
            // RabbitMQ arrêté : le message sera renvoyé
            log.warn("{} non publié pour {} : {}", type, r.getReference(), e.getMessage());
        }
    }

    @Scheduled(fixedDelayString = "${reservation.tache.intervalle:30s}")
    public void renvoyer() {
        reservations.findByEnvoiEnAttenteTrue().forEach(this::publier);
    }
}