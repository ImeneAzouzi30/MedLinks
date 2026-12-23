package com.medlinks.reservationservice;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {"spring.rabbitmq.listener.simple.auto-startup=false", "reservation.tache.intervalle=1h"})
class ReservationServiceApplicationTests {

    @Test
    void contextLoads() {
    }

}
