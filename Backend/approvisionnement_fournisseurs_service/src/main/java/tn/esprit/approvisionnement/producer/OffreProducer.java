package tn.esprit.approvisionnement.producer;

import tn.esprit.approvisionnement.config.RabbitMQConfig;
import tn.esprit.approvisionnement.dto.OffreEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Component
@RequiredArgsConstructor
@Slf4j
public class OffreProducer {
    private final RabbitTemplate rabbit;

    /** Publie après l'enregistrement. RabbitMQ arrêté ne bloque pas le fournisseur. */
    public void publierApresCommit(String cle, OffreEvent e) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    publier(cle, e);
                } catch (AmqpException ex) {
                    log.warn("{} non publié pour l'offre {} : {}", e.type(), e.offreId(), ex.getMessage());
                }
            }
        });
    }

    // les messages sont persistants par défaut
    public void publier(String cle, Object message) {
        rabbit.convertAndSend(RabbitMQConfig.EXCHANGE, cle, message);
        System.out.println("Notification envoyée à RabbitMQ : " + message);
    }
}