package com.example.apigateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.context.annotation.Bean;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;

@SpringBootApplication
@EnableDiscoveryClient
public class ApiGatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }

    @Bean
    public RouteLocator gatewayRoutes(RouteLocatorBuilder builder) {
        return builder.routes()
                .route("PharmacyService", r -> r.path("/api/pharmacies/**")
                        .uri("lb://pharmacy-service"))
                .route("ReservationService", r -> r.path("/api/reservations/**")
                        .uri("lb://reservation-service"))
                .route("MedicineService", r -> r.path("/api/medicines/**")
                        .uri("lb://medicine-service"))
                .route("MedicineDocs", r -> r.path("/medicine-service/v3/api-docs")
                        .filters(f -> f.rewritePath("/medicine-service/(?<segment>.*)", "/${segment}"))
                        .uri("lb://medicine-service"))
                .route("PharmacyDocs", r -> r.path("/pharmacy-service/v3/api-docs")
                        .filters(f -> f.rewritePath("/pharmacy-service/(?<segment>.*)", "/${segment}"))
                        .uri("lb://pharmacy-service"))
                .route("ReservationDocs", r -> r.path("/reservation-service/v3/api-docs")
                        .filters(f -> f.rewritePath("/reservation-service/(?<segment>.*)", "/${segment}"))
                        .uri("lb://reservation-service"))
                .build();
    }
}