package com.medlinks.reservationservice.event;

import com.medlinks.reservationservice.entity.Reservation;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class ReservationPublisher {
    private final RabbitTemplate rabbit;

    // le message dépend du statut : le renvoyer plus tard donne le même résultat
    public void publier(Reservation r) {
        switch (r.getStatut()) {
            // le pharmacien a confirmé : la réservation passe à CONFIRMEE quand le stock est bloqué
            case EN_ATTENTE -> envoyer("ReservationCreated", "reservation.created", r);
            case REFUSEE -> envoyer("ReservationRejected", "reservation.rejected", r);
            case ANNULEE -> envoyer("ReservationCancelled", "reservation.cancelled", r);
            case EXPIREE -> envoyer("ReservationExpired", "reservation.expired", r);
            case RETIREE -> envoyer("ReservationCollected", "reservation.collected", r);
            case CONFIRMEE -> { } // le stock est déjà bloqué : rien à demander
        }
    }

    /** Réservation confirmée : prescription-service passe l'ordonnance jointe à « validée ». */
    public void ordonnanceAcceptee(Reservation r) {
        try {
            rabbit.convertAndSend(RabbitConfig.EXCHANGE, "ordonnance.acceptee",
                    new OrdonnanceEvent(r.getOrdonnanceId(), r.getCode()));
        } catch (AmqpException e) {
            log.warn("Ordonnance {} non annoncée : {}", r.getOrdonnanceId(), e.getMessage());
        }
    }

    private void envoyer(String type, String cle, Reservation r) {
        try {
            rabbit.convertAndSend(RabbitConfig.EXCHANGE, cle, new ReservationEvent(
                    type, r.getCode(), r.getPharmacieId(), r.getMedicamentId(), r.getQuantite()));
        } catch (AmqpException e) {
            // ReservationTache le renverra
            log.warn("{} non publié pour la réservation {} : {}", type, r.getCode(), e.getMessage());
        }
    }
}
