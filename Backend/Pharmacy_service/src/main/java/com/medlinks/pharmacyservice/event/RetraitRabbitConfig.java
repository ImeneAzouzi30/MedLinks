package com.medlinks.pharmacyservice.event;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** File des médicaments retirés du marché : le pharmacien est prévenu, son stock ne change pas. */
@Configuration
public class RetraitRabbitConfig {
    public static final String FILE_RETRAITS = "pharmacy.retraits";

    @Bean
    public Declarables topologieRetraits() {
        Queue retraits = QueueBuilder.durable(FILE_RETRAITS)
                .deadLetterExchange("").deadLetterRoutingKey(RabbitConfig.FILE_REJETS).build();
        return new Declarables(retraits, BindingBuilder.bind(retraits)
                .to(new TopicExchange(RabbitConfig.EXCHANGE_MEDICAMENT)).with("medicine.withdrawn"));
    }
}
