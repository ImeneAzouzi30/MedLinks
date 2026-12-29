package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.dto.NotificationResponse;
import com.medlinks.reservationservice.entity.*;
import com.medlinks.reservationservice.exception.ServiceIndisponibleException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.socket.*;
import tools.jackson.databind.json.JsonMapper;
import java.time.*;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.*;

class NotificationDirecteTest {
    private final JwtDecoder decodeur = mock(JwtDecoder.class);
    private final AccesReservation acces = mock(AccesReservation.class);
    private final NotificationDirecte direct = new NotificationDirecte(decodeur, acces, JsonMapper.builder().build());
    private final NotificationResponse notification = new NotificationResponse(1L, TypeNotification.CONFIRMEE, "R-A", 3L, 2, 1,
            null, LocalDateTime.of(2026, 12, 29, 10, 0), false);

    @BeforeEach
    void preparer() {
        when(decodeur.decode("bon")).thenReturn(jeton(Instant.now().plusSeconds(60)));
        when(decodeur.decode("faux")).thenThrow(new BadJwtException("faux"));
    }

    private Jwt jeton(Instant fin) {
        return new Jwt("bon", fin.minusSeconds(120), fin, Map.of("alg", "none"), Map.of("sub", "s"));
    }

    private WebSocketSession ouvrir(String id, String message) {
        WebSocketSession s = mock(WebSocketSession.class);
        when(s.getId()).thenReturn(id);
        when(s.isOpen()).thenReturn(true);
        direct.afterConnectionEstablished(s);
        if (message != null) direct.handleTextMessage(s, new TextMessage(message));
        return s;
    }

    @Test
    void seulLeDestinataireRecoit() throws Exception {
        WebSocketSession client7 = ouvrir("a", "{\"jeton\":\"bon\",\"userId\":7}");
        WebSocketSession client8 = ouvrir("b", "{\"jeton\":\"bon\",\"userId\":8}");
        WebSocketSession pharmacie7 = ouvrir("c", "{\"jeton\":\"bon\",\"pharmacieId\":7}");
        WebSocketSession sansJeton = ouvrir("d", null);
        direct.envoyer(Destinataire.CLIENT, 7L, notification);
        verify(client7, timeout(2000)).sendMessage(argThat(m -> m.getPayload().toString().contains("\"codeReservation\":\"R-A\"")));
        for (WebSocketSession s : new WebSocketSession[]{client8, pharmacie7, sansJeton}) verify(s, never()).sendMessage(any());
    }

    @Test
    void jetonFauxOuCompteDUnAutreRefuse() throws Exception {
        doThrow(new AccessDeniedException("non")).when(acces).recherche(8L, null, null);
        for (String m : new String[]{"{\"jeton\":\"faux\",\"userId\":7}", "{\"jeton\":\"bon\",\"userId\":8}",
                "{\"jeton\":\"bon\"}", "{\"jeton\":\"bon\",\"userId\":7,\"pharmacieId\":1}", "illisible"})
            verify(ouvrir(m, m)).close(CloseStatus.POLICY_VIOLATION);
    }

    @Test
    void serviceArreteLeSiteReessaiera() throws Exception {
        doThrow(new ServiceIndisponibleException("panne")).when(acces).recherche(7L, null, null);
        verify(ouvrir("a", "{\"jeton\":\"bon\",\"userId\":7}")).close(CloseStatus.SERVICE_RESTARTED);
    }

    @Test
    void jetonExpireLaConnexionSeFerme() throws Exception {
        when(decodeur.decode("bon")).thenReturn(jeton(Instant.now().minusSeconds(1)));
        WebSocketSession s = ouvrir("a", "{\"jeton\":\"bon\",\"userId\":7}");
        direct.entretenir();
        verify(s).close(CloseStatus.POLICY_VIOLATION);
    }

    @Test
    void pageFermeeNeRecoitPlus() throws Exception {
        WebSocketSession s = ouvrir("a", "{\"jeton\":\"bon\",\"userId\":7}");
        direct.afterConnectionClosed(s, CloseStatus.NORMAL);
        direct.entretenir();
        verify(s, never()).sendMessage(any());
    }
}
