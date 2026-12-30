package com.medlinks.reservationservice;

import com.medlinks.reservationservice.entity.*;
import com.medlinks.reservationservice.repository.*;
import com.medlinks.reservationservice.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.rabbitmq.listener.simple.auto-startup=false", "reservation.tache.intervalle=1h",
        "eureka.client.register-with-eureka=false"})
@AutoConfigureMockMvc
class AccesReservationTest {
    @Autowired private MockMvc mvc;
    @MockitoBean private ReservationRepository reservations;
    @MockitoBean private NotificationRepository notifications;
    @MockitoBean private ReservationService service;
    @MockitoBean private NotificationService notificationService;
    @MockitoBean private PharmacieClient pharmacies;
    @MockitoBean private CompteClient comptes;

    // le jeton est celui du compte 7 ; A est sa réservation, B celle du compte 8 ;
    // la pharmacie 1 est au compte 7, la pharmacie 2 au compte 8
    @BeforeEach
    void preparer() {
        when(comptes.estLeCompte(any(), eq(7L))).thenReturn(true);
        when(comptes.moi(any())).thenReturn(7L);
        when(pharmacies.proprietaire(1L)).thenReturn(7L);
        when(pharmacies.proprietaire(2L)).thenReturn(8L);
        reservation(1L, "A", 7L, 2L);
        reservation(2L, "B", 8L, 1L);
        Notification n = new Notification();
        n.setDestinataire(Destinataire.CLIENT);
        n.setDestinataireId(8L);
        when(notifications.findById(5L)).thenReturn(Optional.of(n));
    }

    private void reservation(long id, String code, long userId, long pharmacieId) {
        Reservation r = new Reservation();
        r.setCode(code);
        r.setUserId(userId);
        r.setPharmacieId(pharmacieId);
        when(reservations.findById(id)).thenReturn(Optional.of(r));
        when(reservations.duPanier(code)).thenReturn(List.of(r));
    }

    private RequestPostProcessor role(String role) { return jwt().authorities(new SimpleGrantedAuthority("ROLE_" + role)); }

    private void attendre(MockHttpServletRequestBuilder demande, String role, int statut) throws Exception {
        mvc.perform(role == null ? demande : demande.with(role(role))).andExpect(status().is(statut));
    }

    private MockHttpServletRequestBuilder panier(long userId) {
        return post("/api/reservations/panier").contentType(MediaType.APPLICATION_JSON)
                .content("{\"userId\":" + userId + ",\"pharmacieId\":1,\"lignes\":[{\"medicamentId\":1,\"quantite\":1}]}");
    }

    @Test
    void sansJetonRien() throws Exception {
        attendre(get("/api/reservations").param("userId", "7"), null, 401);
        attendre(panier(7), null, 401);
        attendre(delete("/api/reservations/panier/A"), null, 401);
        attendre(get("/api/reservations/notifications").param("userId", "7"), null, 401);
        verifyNoInteractions(service, notificationService);
    }

    @Test
    void unClientNeVoitEtNAnnuleQueSesReservations() throws Exception {
        attendre(get("/api/reservations").param("userId", "7"), "PATIENT", 200);
        attendre(get("/api/reservations").param("userId", "8"), "PATIENT", 403);
        attendre(get("/api/reservations").param("code", "B"), "PATIENT", 403);
        attendre(get("/api/reservations/1"), "PATIENT", 200);
        attendre(get("/api/reservations/2"), "PATIENT", 403);
        attendre(panier(7), "PATIENT", 201);
        attendre(delete("/api/reservations/panier/A"), "PATIENT", 204);
        attendre(delete("/api/reservations/panier/B"), "PATIENT", 403);
        attendre(delete("/api/reservations/2"), "PATIENT", 403);
        attendre(patch("/api/reservations/notifications/5/lue"), "PATIENT", 403);
    }

    @Test
    void leClientEstLaPersonneConnectee() throws Exception {
        // un userId envoyé dans la demande est ignoré : on ne réserve jamais au nom d'un autre
        attendre(panier(8), "PATIENT", 201);
        verify(service).creerPanier(eq(7L), any());
        attendre(post("/api/reservations").contentType(MediaType.APPLICATION_JSON)
                .content("{\"pharmacieId\":1,\"medicamentId\":1,\"quantite\":1}"), "PATIENT", 201);
        verify(service).creer(eq(7L), any());
        attendre(get("/api/reservations"), null, 401);
        attendre(get("/api/reservations"), "PATIENT", 200);
        verify(service).rechercher(7L, null, null, null);
        attendre(get("/api/reservations/notifications"), "PATIENT", 200);
        verify(notificationService).lister(7L, null);
    }

    @Test
    void unClientNeSupprimeDeSaListeQueSesReservations() throws Exception {
        when(reservations.findAllById(List.of(1L))).thenAnswer(i -> List.of(reservations.findById(1L).orElseThrow()));
        when(reservations.findAllById(List.of(1L, 2L))).thenAnswer(i -> List.of(reservations.findById(1L).orElseThrow(), reservations.findById(2L).orElseThrow()));
        attendre(masquage("1"), null, 401);
        attendre(masquage("1"), "PATIENT", 204);
        attendre(masquage("1,2"), "PATIENT", 403);
        attendre(masquage(""), "PATIENT", 400);
        verify(service, times(1)).masquer(any());
    }

    private MockHttpServletRequestBuilder masquage(String ids) {
        return patch("/api/reservations/masquage").contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[" + ids + "]}");
    }

    @Test
    void seulLAdministrateurLitLesStatistiques() throws Exception {
        attendre(get("/api/reservations/statistiques"), null, 401);
        attendre(get("/api/reservations/statistiques"), "PATIENT", 403);
        attendre(get("/api/reservations/statistiques"), "PHARMACIEN", 403);
        attendre(get("/api/reservations/statistiques"), "ADMIN", 200);
    }

    @Test
    void seuleLAdministrationPeutListerToutesLesReservations() throws Exception {
        attendre(get("/api/reservations/admin"), null, 401);
        attendre(get("/api/reservations/admin"), "PATIENT", 403);
        attendre(get("/api/reservations/admin"), "ADMIN", 200);
        verify(service).toutes();
    }

    @Test
    void uneOrdonnanceMontreSeulementLesReservationsDuCompte() throws Exception {
        Reservation chezMoi = new Reservation();
        chezMoi.setUserId(8L);
        chezMoi.setPharmacieId(1L);
        Reservation ailleurs = new Reservation();
        ailleurs.setUserId(8L);
        ailleurs.setPharmacieId(2L);
        when(service.parOrdonnance(eq("o1"), any())).thenAnswer(i -> {
            java.util.function.Predicate<Reservation> visible = i.getArgument(1);
            org.assertj.core.api.Assertions.assertThat(visible.test(ailleurs)).isFalse();
            boolean pharmacien = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication()
                    .getAuthorities().stream().anyMatch(r -> r.getAuthority().equals("ROLE_PHARMACIEN"));
            org.assertj.core.api.Assertions.assertThat(visible.test(chezMoi)).isEqualTo(pharmacien);
            return List.of();
        });
        attendre(get("/api/reservations/ordonnances/o1"), null, 401);
        attendre(get("/api/reservations/ordonnances/o1"), "PATIENT", 200);
        attendre(get("/api/reservations/ordonnances/o1"), "PHARMACIEN", 200);
    }

    @Test
    void unPharmacienDecidePourSaPharmacieSeulement() throws Exception {
        attendre(get("/api/reservations").param("pharmacieId", "1"), "PHARMACIEN", 200);
        attendre(get("/api/reservations").param("pharmacieId", "2"), "PHARMACIEN", 403);
        attendre(patch("/api/reservations/panier/B/remise"), "PHARMACIEN", 200);
        attendre(patch("/api/reservations/panier/A/remise"), "PHARMACIEN", 403);
        attendre(patch("/api/reservations/1/remise"), "PHARMACIEN", 403);
        attendre(patch("/api/reservations/panier/B/remise"), "PATIENT", 403);
    }
}
