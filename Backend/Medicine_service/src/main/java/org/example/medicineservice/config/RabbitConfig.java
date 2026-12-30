package org.example.medicineservice.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.AmqpAdmin;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.CachingConnectionFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitAdmin;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "medicine.exchange";
    public static final String KEY_CREATED = "medicine.created";
    public static final String KEY_UPDATED = "medicine.updated";
    public static final String KEY_DELETED = "medicine.deleted";
    public static final String KEY_WITHDRAWN = "medicine.withdrawn";
    public static final String QUEUE_RETRAITS = "medicine.retraits";

    /** Exchange de type topic : les autres services s'y abonnent avec leur propre queue ("medicine.*"). */
    @Bean
    public TopicExchange medicineExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    /** File durable où les retraits attendent d'être consommés. */
    @Bean
    public Queue retraitsQueue() {
        return new Queue(QUEUE_RETRAITS, true);
    }

    @Bean
    public Binding retraitsBinding(Queue retraitsQueue, TopicExchange medicineExchange) {
        return BindingBuilder.bind(retraitsQueue).to(medicineExchange).with(KEY_WITHDRAWN);
    }

    /** Messages envoyés en JSON. */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }

    // Beans définis explicitement : l'auto-configuration RabbitMQ n'est pas active avec ce classpath.
    // @ConditionalOnMissingBean : ils s'effacent si Spring Boot les fournit un jour lui-même.
    // La connexion n'est ouverte qu'au premier envoi : le service démarre même si RabbitMQ est arrêté.

    @Bean
    @ConditionalOnMissingBean(ConnectionFactory.class)
    public CachingConnectionFactory rabbitConnectionFactory(
            @Value("${spring.rabbitmq.host:localhost}") String host,
            @Value("${spring.rabbitmq.port:5672}") int port,
            @Value("${spring.rabbitmq.username:guest}") String username,
            @Value("${spring.rabbitmq.password:guest}") String password) {
        CachingConnectionFactory cf = new CachingConnectionFactory(host, port);
        cf.setUsername(username);
        cf.setPassword(password);
        cf.setConnectionTimeout(2000);
        return cf;
    }

    @Bean
    @ConditionalOnMissingBean(AmqpAdmin.class)
    public RabbitAdmin amqpAdmin(ConnectionFactory connectionFactory) {
        return new RabbitAdmin(connectionFactory);
    }

    @Bean
    @ConditionalOnMissingBean(RabbitTemplate.class)
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory, MessageConverter jsonMessageConverter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(jsonMessageConverter);
        return template;
    }
}