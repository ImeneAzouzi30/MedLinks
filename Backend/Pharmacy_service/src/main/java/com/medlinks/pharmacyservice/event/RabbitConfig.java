package com.medlinks.pharmacyservice.event;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {
    public static final String EXCHANGE = "pharmacy.exchange";
    public static final String EXCHANGE_RESERVATION = "reservation.exchange";
    public static final String FILE_RESERVATIONS = "pharmacy.reservations";
    public static final String FILE_REJETS = FILE_RESERVATIONS + ".dlq";
    public static final String EXCHANGE_MEDICAMENT = "medicine.exchange";
    public static final String FILE_MEDICAMENTS = "pharmacy.medicaments";

    @Bean
    public Declarables topologie() {
        TopicExchange pharmacie = new TopicExchange(EXCHANGE);
        TopicExchange reservation = new TopicExchange(EXCHANGE_RESERVATION);
        // un message en échec après les nouvelles tentatives part dans la file .dlq
        Queue file = QueueBuilder.durable(FILE_RESERVATIONS)
                .deadLetterExchange("").deadLetterRoutingKey(FILE_REJETS).build();
        Queue rejets = QueueBuilder.durable(FILE_REJETS).build();
        TopicExchange medicament = new TopicExchange(EXCHANGE_MEDICAMENT);
        Queue medicaments = QueueBuilder.durable(FILE_MEDICAMENTS)
                .deadLetterExchange("").deadLetterRoutingKey(FILE_REJETS).build();
        return new Declarables(pharmacie, reservation, medicament, file, medicaments, rejets,
                BindingBuilder.bind(medicaments).to(medicament).with("medicine.deleted"),
                BindingBuilder.bind(file).to(reservation).with("reservation.created"),
                BindingBuilder.bind(file).to(reservation).with("reservation.rejected"),
                BindingBuilder.bind(file).to(reservation).with("reservation.cancelled"),
                BindingBuilder.bind(file).to(reservation).with("reservation.expired"),
                BindingBuilder.bind(file).to(reservation).with("reservation.collected"));
    }

    @Bean
    public MessageConverter convertisseurJson() { return new JacksonJsonMessageConverter(); }
}
