package com.medlinks.reservationservice;

import com.medlinks.reservationservice.client.OffreClient;
import com.medlinks.reservationservice.dto.OffreInfo;
import com.medlinks.reservationservice.entity.ReservationOffre;
import com.medlinks.reservationservice.producer.OffreReservationProducer;
import com.medlinks.reservationservice.repository.ReservationOffreRepository;
import feign.FeignException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Un fournisseur voit les réservations de ses offres, et seulement celles-là. */
@SpringBootTest(properties = {"spring.rabbitmq.listener.simple.auto-startup=false", "reservation.tache.intervalle=1h",
        "eureka.client.register-with-eureka=false"})
@AutoConfigureMockMvc
@Transactional
class OffresRecuesTest {
    private static final String RECUES = "/api/reservations/offres/recues";
    // numéros très grands : aucune vraie offre ne les porte
    private static final long OFFRE_A = 900_000_001L, OFFRE_B = 900_000_002L;

    @Autowired private MockMvc mvc;
    @Autowired private ReservationOffreRepository reservations;
    @MockitoBean private OffreClient offres;
    @MockitoBean private OffreReservationProducer producer;

    @BeforeEach
    void preparer() {
        when(offres.mesOffres("Bearer jeton-a")).thenReturn(List.of(offre(OFFRE_A)));
        when(offres.mesOffres("Bearer jeton-b")).thenReturn(List.of(offre(OFFRE_B)));
        reservation(OFFRE_A, "Sarra Ben Ali", 2);
        reservation(OFFRE_B, "Karim Trabelsi", 5);
    }

    private OffreInfo offre(long id) { return new OffreInfo(id, "F", "Panadol", BigDecimal.ZERO, 10); }

    private void reservation(long offreId, String nom, int quantite) {
        ReservationOffre r = new ReservationOffre();
        r.setCompte("compte-secret");
        r.setNomClient(nom);
        r.setOffreId(offreId);
        r.setMedicamentNom("Panadol");
        r.setQuantite(quantite);
        r.setDateCreation(LocalDateTime.now());
        reservations.save(r);
    }

    private RequestPostProcessor jeton(String valeur, String role) {
        return jwt().jwt(j -> j.tokenValue(valeur).claim("given_name", "Sarra").claim("family_name", "Ben Ali"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    @Test
    void chaqueFournisseurVoitSeulementSesReservations() throws Exception {
        mvc.perform(get(RECUES).with(jeton("jeton-a", "FOURNISSEUR"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nomClient").value("Sarra Ben Ali"))
                .andExpect(jsonPath("$[0].quantite").value(2))
                .andExpect(jsonPath("$[0].compte").doesNotExist());
        mvc.perform(get(RECUES).with(jeton("jeton-b", "FOURNISSEUR"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nomClient").value("Karim Trabelsi"));
    }

    @Test
    void ajouterUnNumeroDansLAdresseNeChangeRien() throws Exception {
        mvc.perform(get(RECUES).param("offreId", "" + OFFRE_B).param("fournisseurNom", "F").with(jeton("jeton-a", "FOURNISSEUR")))
                .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].offreId").value(OFFRE_A));
    }

    @Test
    void autresRolesRefuses() throws Exception {
        mvc.perform(get(RECUES)).andExpect(status().isUnauthorized());
        for (String role : List.of("PATIENT", "PHARMACIEN", "ADMIN"))
            mvc.perform(get(RECUES).with(jeton("jeton-a", role))).andExpect(status().isForbidden());
        verify(offres, never()).mesOffres(any());
    }

    @Test
    void sansOffreListeVideEtServiceArrete503() throws Exception {
        when(offres.mesOffres("Bearer vide")).thenReturn(List.of());
        mvc.perform(get(RECUES).with(jeton("vide", "FOURNISSEUR"))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        when(offres.mesOffres("Bearer sans-profil")).thenThrow(mock(FeignException.NotFound.class));
        mvc.perform(get(RECUES).with(jeton("sans-profil", "FOURNISSEUR"))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        when(offres.mesOffres("Bearer panne")).thenThrow(mock(FeignException.ServiceUnavailable.class));
        mvc.perform(get(RECUES).with(jeton("panne", "FOURNISSEUR"))).andExpect(status().isServiceUnavailable());
    }

    @Test
    void leNomVientDuJeton() throws Exception {
        when(offres.findById(OFFRE_A, "Bearer client")).thenReturn(offre(OFFRE_A));
        mvc.perform(post("/api/reservations/offres").with(jeton("client", "PATIENT")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"offreId\":" + OFFRE_A + ",\"quantite\":3,\"nomClient\":\"Faux Nom\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.nomClient").doesNotExist());
        ArgumentCaptor<ReservationOffre> r = ArgumentCaptor.forClass(ReservationOffre.class);
        verify(producer).publier(r.capture());
        assertEquals("Sarra Ben Ali", r.getValue().getNomClient());
    }
}
