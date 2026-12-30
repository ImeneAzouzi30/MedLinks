package com.medlinks.prescription.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE_NAME = "medlinks.events";
    public static final String ROUTING_KEY_UPLOADED = "prescription.uploaded";
    public static final String ROUTING_KEY_VALIDATED = "prescription.validated";
    public static final String ROUTING_KEY_REJECTED = "prescription.rejected";
    public static final String PRESCRIPTION_AUDIT_QUEUE = "prescription.events.queue";
    // messages de reservation-service
    public static final String RESERVATION_EXCHANGE = "reservation.exchange";
    public static final String CONFIRMED_QUEUE = "prescription.reservations";

    @Bean
    public TopicExchange medlinksEventsExchange() {
        return new TopicExchange(EXCHANGE_NAME, true, false);
    }

    @Bean
    public Queue prescriptionAuditQueue() {
        return new Queue(PRESCRIPTION_AUDIT_QUEUE, true);
    }

    @Bean
    public Binding prescriptionEventsBinding(Queue prescriptionAuditQueue, TopicExchange medlinksEventsExchange) {
        return BindingBuilder.bind(prescriptionAuditQueue)
                .to(medlinksEventsExchange)
                .with("prescription.*");
    }

    @Bean
    public Declarables reservationTopology() {
        TopicExchange reservations = new TopicExchange(RESERVATION_EXCHANGE);
        // un message en échec après les nouvelles tentatives part dans la file .dlq
        Queue confirmed = QueueBuilder.durable(CONFIRMED_QUEUE)
                .deadLetterExchange("").deadLetterRoutingKey(CONFIRMED_QUEUE + ".dlq").build();
        Queue rejected = QueueBuilder.durable(CONFIRMED_QUEUE + ".dlq").build();
        return new Declarables(reservations, confirmed, rejected,
                BindingBuilder.bind(confirmed).to(reservations).with("ordonnance.acceptee"));
    }

    @Bean
    public MessageConverter jacksonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
