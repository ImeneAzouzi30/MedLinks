package org.example.medicineservice.event;

import org.example.medicineservice.config.RabbitConfig;
import org.example.medicineservice.entity.Medicine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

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

    private void publish(String type, String routingKey, Medicine m) {
        MedicineEvent event = new MedicineEvent(type, m.getId(), m.getName(), m.getActiveIngredient(),
                Instant.now().toString());
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, routingKey, event);
            log.info("Event {} published for medicine {}", type, m.getId());
        } catch (Exception ex) {
            log.warn("Could not publish {} for medicine {}: {}", type, m.getId(), ex.getMessage());
        }
    }
}