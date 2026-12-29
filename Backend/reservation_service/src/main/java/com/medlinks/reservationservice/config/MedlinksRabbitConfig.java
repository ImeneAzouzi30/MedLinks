package com.medlinks.reservationservice.config;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Échange partagé avec l'approvisionnement. RabbitConfig (pharmacies) reste inchangé. */
@Configuration
public class MedlinksRabbitConfig {
    public static final String EXCHANGE = "medlinks.topic";
    public static final String FILE_REFUS = "reservation.offres.refus";

    @Bean
    public Declarables topologieOffres() {
        TopicExchange echange = new TopicExchange(EXCHANGE);
        Queue refus = QueueBuilder.durable(FILE_REFUS)
                .deadLetterExchange("").deadLetterRoutingKey(FILE_REFUS + ".dlq").build();
        Queue rejets = QueueBuilder.durable(FILE_REFUS + ".dlq").build();
        return new Declarables(echange, refus, rejets,
                BindingBuilder.bind(refus).to(echange).with("reservation.refused"));
    }
}