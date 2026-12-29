package tn.esprit.approvisionnement.consumer;

import tn.esprit.approvisionnement.config.RabbitMQConfig;
import tn.esprit.approvisionnement.dto.OffreEvent;
import com.rabbitmq.client.Channel;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;
import tn.esprit.approvisionnement.service.NotificationOffreS;

import java.io.IOException;

/** Transforme offre.published et offre.exhausted en notifications. */
@Component
@RequiredArgsConstructor
@Slf4j
public class OffreConsumer {
    private final NotificationOffreS notifications;

    @RabbitListener(queues = RabbitMQConfig.FILE_OFFRES, ackMode = "MANUAL")
    public void recevoir(OffreEvent e, Channel canal,
                         @Header(AmqpHeaders.DELIVERY_TAG) long tag,
                         @Header(name = AmqpHeaders.REDELIVERED, required = false) Boolean dejaLivre) throws IOException {
        try {
            System.out.println("===========================");
            System.out.println(" NOUVELLE NOTIFICATION ");
            System.out.println("===========================");
            System.out.println(e.type() + " : " + e.medicamentNom() + " (" + e.fournisseurNom() + ")");
            System.out.println("===========================");
            notifications.offre(e);
            canal.basicAck(tag, false);
        } catch (Exception ex) {
            log.error("Échec sur {} {}", e.type(), e.eventId(), ex);
            canal.basicNack(tag, false, !Boolean.TRUE.equals(dejaLivre));
        }
    }
}