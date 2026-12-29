package tn.esprit.approvisionnement.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Échange de type topic : chaque file choisit les événements qu'elle reçoit. */
@Configuration
public class RabbitMQConfig {
    public static final String EXCHANGE = "medlinks.topic";
    public static final String FILE_RESERVATIONS = "approvisionnement.reservations";
    public static final String FILE_OFFRES = "approvisionnement.offres";

    public static final String OFFRE_PUBLIEE = "offre.published";
    public static final String OFFRE_EPUISEE = "offre.exhausted";
    public static final String RESERVATION_REFUSEE = "reservation.refused";

    @Bean
    public Declarables topologie() {
        TopicExchange echange = new TopicExchange(EXCHANGE);
        Queue reservations = file(FILE_RESERVATIONS);
        Queue offres = file(FILE_OFFRES);
        return new Declarables(echange,
                reservations, rejets(FILE_RESERVATIONS), offres, rejets(FILE_OFFRES),
                BindingBuilder.bind(reservations).to(echange).with("reservation.confirmed"),
                BindingBuilder.bind(reservations).to(echange).with("reservation.expired"),
                BindingBuilder.bind(offres).to(echange).with("offre.*"));
    }

    // un message en échec part dans la file .dlq (Dead-Letter Queue)
    private Queue file(String nom) {
        return QueueBuilder.durable(nom).deadLetterExchange("").deadLetterRoutingKey(nom + ".dlq").build();
    }

    private Queue rejets(String nom) {
        return QueueBuilder.durable(nom + ".dlq").build();
    }

    @Bean
    public MessageConverter convertisseurJson() {
        return new JacksonJsonMessageConverter();
    }
}