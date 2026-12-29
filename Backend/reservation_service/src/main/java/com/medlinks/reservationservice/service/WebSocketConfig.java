package com.medlinks.reservationservice.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketConfigurer {
    private final NotificationDirecte notifications;
    @Value("${reservation.site}") private String site;

    /** Seul le site peut ouvrir la connexion, à travers la Gateway. */
    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registre) {
        registre.addHandler(notifications, "/ws/notifications").setAllowedOrigins(site);
    }
}
