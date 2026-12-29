package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.dto.NotificationResponse;
import com.medlinks.reservationservice.entity.Destinataire;
import com.medlinks.reservationservice.exception.ServiceIndisponibleException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.databind.json.JsonMapper;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Envoie les notifications dès leur création, par WebSocket.
 * Un navigateur ne peut pas mettre de jeton dans l'en-tête d'un WebSocket : il l'envoie dans son premier message.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationDirecte extends TextWebSocketHandler {
    private static final int ATTENTE_JETON = 10;

    private final JwtDecoder decodeur;
    private final AccesReservation acces;
    private final JsonMapper json;
    private final Map<String, Connexion> connexions = new ConcurrentHashMap<>();

    /** Premier message du site : son jeton, et le client ou la pharmacie à suivre. */
    record Abonnement(String jeton, Long userId, Long pharmacieId) {}

    // destinataire absent : le jeton n'est pas encore arrivé ; fin : au-delà, la connexion est fermée
    private record Connexion(WebSocketSession session, Destinataire destinataire, Long id, Instant fin) {}

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        // plusieurs notifications peuvent partir en même temps vers la même page
        WebSocketSession sure = new ConcurrentWebSocketSessionDecorator(session, 5_000, 64 * 1024);
        connexions.put(session.getId(), new Connexion(sure, null, null, Instant.now().plusSeconds(ATTENTE_JETON)));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        Connexion c = connexions.get(session.getId());
        if (c == null || c.destinataire() != null) return;
        try {
            Abonnement a = json.readValue(message.getPayload(), Abonnement.class);
            if ((a.userId() == null) == (a.pharmacieId() == null))
                throw new IllegalArgumentException("Indiquez userId ou pharmacieId");
            Jwt jeton = decodeur.decode(a.jeton());
            verifier(jeton, a);
            Connexion ouverte = new Connexion(c.session(), a.userId() != null ? Destinataire.CLIENT : Destinataire.PHARMACIE,
                    a.userId() != null ? a.userId() : a.pharmacieId(), jeton.getExpiresAt());
            // replace et non put : la page a pu être fermée pendant la vérification
            connexions.replace(session.getId(), c, ouverte);
        } catch (ServiceIndisponibleException e) {
            fermer(c, CloseStatus.SERVICE_RESTARTED);
        } catch (RuntimeException e) {
            // jeton faux ou expiré, compte d'un autre, message illisible
            log.debug("Notifications en direct refusées : {}", e.getMessage());
            fermer(c, CloseStatus.POLICY_VIOLATION);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus statut) { connexions.remove(session.getId()); }

    /** Sans attendre : une page lente ne doit pas retarder la réservation. */
    public void envoyer(Destinataire destinataire, Long id, NotificationResponse notification) {
        CompletableFuture.runAsync(() -> {
            TextMessage message = new TextMessage(json.writeValueAsString(notification));
            connexions.values().stream()
                    .filter(c -> c.destinataire() == destinataire && id.equals(c.id()) && !finie(c))
                    .forEach(c -> ecrire(c, message));
        });
    }

    /** Ferme les connexions sans jeton ou au jeton expiré ; le ping garde les autres ouvertes. */
    @Scheduled(fixedDelay = 25_000)
    void entretenir() {
        connexions.values().forEach(c -> {
            if (finie(c)) fermer(c, CloseStatus.POLICY_VIOLATION);
            else ecrire(c, new PingMessage());
        });
    }

    // mêmes règles que pour lire les notifications par l'API
    private void verifier(Jwt jeton, Abonnement a) {
        SecurityContext contexte = SecurityContextHolder.createEmptyContext();
        contexte.setAuthentication(SecurityConfig.roles().convert(jeton));
        SecurityContextHolder.setContext(contexte);
        try {
            acces.recherche(a.userId(), a.pharmacieId(), null);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private boolean finie(Connexion c) { return c.fin() != null && Instant.now().isAfter(c.fin()); }

    private void ecrire(Connexion c, WebSocketMessage<?> message) {
        try {
            c.session().sendMessage(message);
        } catch (IOException | RuntimeException e) {
            // la notification est en base : le site la relira
            fermer(c, CloseStatus.SESSION_NOT_RELIABLE);
        }
    }

    private void fermer(Connexion c, CloseStatus statut) {
        connexions.remove(c.session().getId());
        try {
            c.session().close(statut);
        } catch (IOException e) {
            log.debug("Connexion déjà fermée : {}", e.getMessage());
        }
    }
}
