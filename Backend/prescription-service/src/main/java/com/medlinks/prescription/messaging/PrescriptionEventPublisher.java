package com.medlinks.prescription.messaging;

import com.medlinks.prescription.config.RabbitMQConfig;
import com.medlinks.prescription.model.Prescription;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PrescriptionEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    public void publishUploaded(Prescription prescription) {
        publish(RabbitMQConfig.ROUTING_KEY_UPLOADED, prescription, null, null);
    }

    public void publishValidated(Prescription prescription) {
        publish(RabbitMQConfig.ROUTING_KEY_VALIDATED, prescription, prescription.getVerifiedByPharmacistId(), null);
    }

    public void publishRejected(Prescription prescription) {
        publish(RabbitMQConfig.ROUTING_KEY_REJECTED, prescription, prescription.getVerifiedByPharmacistId(), prescription.getRejectionReason());
    }

    private void publish(String routingKey, Prescription prescription, Long pharmacistId, String reason) {
        List<PrescriptionEvent.EventItem> eventItems = prescription.getItems().stream()
                .map(item -> PrescriptionEvent.EventItem.builder()
                        .medicineId(item.getMedicineId())
                        .prescribedQuantity(item.getPrescribedQuantity())
                        .build())
                .toList();

        PrescriptionEvent event = PrescriptionEvent.builder()
                .eventId(UUID.randomUUID())
                .occurredAt(LocalDateTime.now())
                .prescriptionId(prescription.getId())
                .patientId(prescription.getPatientId())
                .validationStatus(prescription.getValidationStatus())
                .items(eventItems)
                .pharmacistId(pharmacistId)
                .reason(reason)
                .build();

        try {
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, routingKey, event);
            log.info("Événement RabbitMQ publié [exchange={}, routingKey={}, prescriptionId={}, eventId={}]",
                    RabbitMQConfig.EXCHANGE_NAME, routingKey, prescription.getId(), event.getEventId());
        } catch (Exception ex) {
            log.error("Impossible de publier l'événement RabbitMQ [routingKey={}, prescriptionId={}]. L'ordonnance reste enregistrée.",
                    routingKey, prescription.getId(), ex);
        }
    }
}
