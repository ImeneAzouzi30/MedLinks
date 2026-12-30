package org.example.medicineservice.event;

import org.example.medicineservice.config.RabbitConfig;
import org.example.medicineservice.entity.Medicine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;

/** Publie les événements du référentiel. Si RabbitMQ est arrêté, le service continue à fonctionner. */
@Component
public class MedicineEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(MedicineEventPublisher.class);

    private final RabbitTemplate rabbitTemplate;

    public MedicineEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void created(Medicine m) {
        publish("MedicineCreated", RabbitConfig.KEY_CREATED, m);
    }

    public void updated(Medicine m) {
        publish("MedicineUpdated", RabbitConfig.KEY_UPDATED, m);
    }

    public void deleted(Medicine m) {
        publish("MedicineDeleted", RabbitConfig.KEY_DELETED, m);
    }

    public void withdrawn(Medicine m, String motif) {
        envoyerApresCommit(RabbitConfig.KEY_WITHDRAWN, new MedicineWithdrawnEvent("MedicineWithdrawn",
                m.getId(), m.getName(), m.getActiveIngredient(), motif, Instant.now().toString()), m.getId());
    }

    private void publish(String type, String routingKey, Medicine m) {
        MedicineEvent event = new MedicineEvent(type, m.getId(), m.getName(), m.getActiveIngredient(),
                Instant.now().toString());
        envoyerApresCommit(routingKey, event, m.getId());
    }

    // après la fin de la transaction : on n'annonce que ce qui est vraiment enregistré
    private void envoyerApresCommit(String routingKey, Object event, Long medicineId) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    envoyer(routingKey, event, medicineId);
                }
            });
        } else {
            envoyer(routingKey, event, medicineId);
        }
    }

    private void envoyer(String routingKey, Object event, Long medicineId) {
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, routingKey, event);
            log.info("Event {} published for medicine {}", routingKey, medicineId);
        } catch (Exception ex) {
            log.warn("Could not publish {} for medicine {}: {}", routingKey, medicineId, ex.getMessage());
        }
    }
}
