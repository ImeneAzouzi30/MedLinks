package tn.esprit.approvisionnement.consumer;

import tn.esprit.approvisionnement.config.RabbitMQConfig;
import tn.esprit.approvisionnement.dto.ReservationOffreEvent;
import tn.esprit.approvisionnement.producer.OffreProducer;
import com.rabbitmq.client.Channel;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;
import tn.esprit.approvisionnement.service.StockOffreS;

import java.io.IOException;

/** Consomme les événements de MS5, avec acquittement manuel. */
@Component
@RequiredArgsConstructor
@Slf4j
public class ReservationConsumer {
    private final StockOffreS stock;
    private final OffreProducer producer;

    @RabbitListener(queues = RabbitMQConfig.FILE_RESERVATIONS, ackMode = "MANUAL")
    public void recevoir(ReservationOffreEvent e, Channel canal,
                         @Header(AmqpHeaders.DELIVERY_TAG) long tag,
                         @Header(name = AmqpHeaders.REDELIVERED, required = false) Boolean dejaLivre) throws IOException {
        try {
            log.info("Reçu {} {}", e.type(), e.reference());
            if ("ReservationConfirmed".equals(e.type())) {
                StockOffreS.Resultat r = stock.confirmer(e);
                // plus assez de stock : MS5 doit annuler sa réservation
                if (r.refusee())
                    producer.publier(RabbitMQConfig.RESERVATION_REFUSEE, new ReservationOffreEvent(
                            "ReservationRefused", e.reference(), e.offreId(), e.quantite(), e.compte(), e.medicamentNom()));
                if (r.epuisee() != null)
                    producer.publier(RabbitMQConfig.OFFRE_EPUISEE, r.epuisee());
            } else {
                stock.liberer(e);
            }
            canal.basicAck(tag, false);
        } catch (Exception ex) {
            log.error("Échec sur {} {}", e.type(), e.reference(), ex);
            // un second essai, puis la Dead-Letter Queue
            canal.basicNack(tag, false, !Boolean.TRUE.equals(dejaLivre));
        }
    }
}