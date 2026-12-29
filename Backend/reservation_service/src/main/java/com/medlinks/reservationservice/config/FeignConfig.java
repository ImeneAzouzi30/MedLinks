package com.medlinks.reservationservice.config;

import com.medlinks.reservationservice.client.OffreClient;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Configuration;

/** Active OpenFeign sans modifier la classe principale. */
@Configuration
@EnableFeignClients(clients = OffreClient.class)
public class FeignConfig {
}