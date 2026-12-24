package com.medlinks.reservationservice;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {"spring.rabbitmq.listener.simple.auto-startup=false", "reservation.tache.intervalle=1h",
        "eureka.client.register-with-eureka=false"})
class ReservationServiceApplicationTests {

    @Test
    void contextLoads() {
    }

}
