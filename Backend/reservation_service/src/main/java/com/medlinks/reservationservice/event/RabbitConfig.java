package com.medlinks.reservationservice.event;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {
    public static final String EXCHANGE = "reservation.exchange";
    public static final String EXCHANGE_PHARMACIE = "pharmacy.exchange";
    public static final String FILE_STOCKS = "reservation.stocks";
    public static final String FILE_REJETS = FILE_STOCKS + ".dlq";

    @Bean
    public Declarables topologie() {
        TopicExchange reservation = new TopicExchange(EXCHANGE);
        TopicExchange pharmacie = new TopicExchange(EXCHANGE_PHARMACIE);
        // un message en échec après les nouvelles tentatives part dans la file .dlq
        Queue file = QueueBuilder.durable(FILE_STOCKS)
                .deadLetterExchange("").deadLetterRoutingKey(FILE_REJETS).build();
        Queue rejets = QueueBuilder.durable(FILE_REJETS).build();
        return new Declarables(reservation, pharmacie, file, rejets,
                BindingBuilder.bind(file).to(pharmacie).with("stock.reserved"),
                BindingBuilder.bind(file).to(pharmacie).with("stock.refused"),
                BindingBuilder.bind(file).to(pharmacie).with("stock.released"),
                BindingBuilder.bind(file).to(pharmacie).with("stock.collected"));
    }

    @Bean
    public MessageConverter convertisseurJson() { return new JacksonJsonMessageConverter(); }
}
