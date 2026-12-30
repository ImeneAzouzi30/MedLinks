package com.medlinks.pharmacyservice;

import com.medlinks.pharmacyservice.entity.Pharmacie;
import com.medlinks.pharmacyservice.exception.ServiceIndisponibleException;
import com.medlinks.pharmacyservice.repository.PharmacieRepository;
import com.medlinks.pharmacyservice.service.CompteClient;
import com.medlinks.pharmacyservice.service.PharmacieService;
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
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.rabbitmq.listener.simple.auto-startup=false", "eureka.client.register-with-eureka=false"})
@AutoConfigureMockMvc
class AccesPharmacieTest {
    @Autowired private MockMvc mvc;
    @MockitoBean private PharmacieRepository repo;
    @MockitoBean private PharmacieService service;
    @MockitoBean private CompteClient comptes;

    // la pharmacie 1 appartient au compte 7, la pharmacie 2 au compte 8 ; le jeton est celui du compte 7
    @BeforeEach
    void preparer() {
        for (long id = 1; id <= 2; id++) {
            Pharmacie p = new Pharmacie();
            p.setId(id);
            p.setProprietaireId(id + 6);
            when(repo.findById(id)).thenReturn(Optional.of(p));
        }
        when(comptes.estLeCompte(any(), eq(7L))).thenReturn(true);
        when(comptes.moi(any())).thenReturn(7L);
    }

    private RequestPostProcessor role(String role) { return jwt().authorities(new SimpleGrantedAuthority("ROLE_" + role)); }

    private MockHttpServletRequestBuilder activation(long id) {
        return patch("/api/pharmacies/{id}/activation", id).contentType(MediaType.APPLICATION_JSON).content("{\"actif\":false}");
    }

    private MockHttpServletRequestBuilder validation() {
        return patch("/api/pharmacies/1/validate").contentType(MediaType.APPLICATION_JSON).content("{\"valide\":true}");
    }

    private MockHttpServletRequestBuilder creation(long compte) { return fiche(post("/api/pharmacies"), compte); }

    private MockHttpServletRequestBuilder fiche(MockHttpServletRequestBuilder demande, long compte) {
        return demande.contentType(MediaType.APPLICATION_JSON).content("""
                {"nom":"Test","adresse":"1 rue A","ville":"Tunis","latitude":36.8,"longitude":10.2,
                 "typePharmacie":"JOUR","proprietaireId":%d,"pharmacien":{"nom":"Test","prenom":"Test",
                 "email":"test@exemple.tn","telephone":"20 000 000","numeroOrdre":"T-1"}}""".formatted(compte));
    }

    @Test
    void piecesDossiersEtAlertesPrives() throws Exception {
        for (String prive : new String[]{"pieces", "pieces/5", "dossier", "notifications"}) {
            mvc.perform(get("/api/pharmacies/1/" + prive)).andExpect(status().isUnauthorized());
            mvc.perform(get("/api/pharmacies/2/" + prive).with(role("PHARMACIEN"))).andExpect(status().isForbidden());
        }
        // adresse encodée : même règle
        mvc.perform(get(java.net.URI.create("/api/pharmacies/1/%70ieces"))).andExpect(status().is4xxClientError());
        mvc.perform(get("/api/pharmacies/1/dossier").with(role("PHARMACIEN"))).andExpect(status().isOk());
        mvc.perform(get("/api/pharmacies/2/dossier").with(role("ADMIN"))).andExpect(status().isOk());
        mvc.perform(get("/api/pharmacies/alertes").param("userId", "7")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/pharmacies/alertes").param("userId", "7").with(role("PATIENT"))).andExpect(status().isOk());
        mvc.perform(get("/api/pharmacies/alertes").with(role("PATIENT"))).andExpect(status().isOk());
        mvc.perform(get("/api/pharmacies/alertes").param("userId", "8").with(role("PATIENT"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/pharmacies/alertes/demandes").with(role("PATIENT"))).andExpect(status().isForbidden());
    }

    @Test
    void lecturesPubliques() throws Exception {
        mvc.perform(get("/api/pharmacies/1/stocks")).andExpect(status().isOk());
        mvc.perform(get("/api/pharmacies").header("Authorization", "Bearer expire")).andExpect(status().isOk());
        mvc.perform(get("/api/pharmacies")).andExpect(status().isOk());
    }

    @Test
    void seulLAdministrateurRattacheEtLeCompteDoitExister() throws Exception {
        MockHttpServletRequestBuilder demande = patch("/api/pharmacies/1/proprietaire")
                .contentType(MediaType.APPLICATION_JSON).content("{\"proprietaireId\":9}");
        mvc.perform(demande).andExpect(status().isUnauthorized());
        mvc.perform(demande.with(role("PHARMACIEN"))).andExpect(status().isForbidden());
        mvc.perform(demande.with(role("ADMIN"))).andExpect(status().isOk());
        verify(service).rattacher(1L, 9L);

        doThrow(new IllegalArgumentException("Aucun compte")).when(comptes).verifierPharmacien(any(), eq(9L));
        mvc.perform(demande.with(role("ADMIN"))).andExpect(status().isBadRequest());
        mvc.perform(creation(9).with(role("ADMIN"))).andExpect(status().isBadRequest());
        verify(service, never()).creer(any(), any());
        verify(service, times(1)).rattacher(anyLong(), anyLong());
    }

    @Test
    void serviceUtilisateurArreteRepond503() throws Exception {
        ServiceIndisponibleException panne = new ServiceIndisponibleException("Service arrêté");
        when(comptes.estLeCompte(any(), anyLong())).thenThrow(panne);
        when(comptes.moi(any())).thenThrow(panne);
        doThrow(panne).when(comptes).verifierPharmacien(any(), anyLong());
        // refusé par le contrôle d'accès, avant le contrôleur
        mvc.perform(activation(1).with(role("PHARMACIEN"))).andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value("Service arrêté"));
        // refusé dans le contrôleur
        mvc.perform(creation(7).with(role("PHARMACIEN"))).andExpect(status().isServiceUnavailable());
        mvc.perform(creation(7).with(role("ADMIN"))).andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value("Service arrêté"));
        verifyNoInteractions(service);
        // le catalogue public reste lisible
        mvc.perform(get("/api/pharmacies")).andExpect(status().isOk());
    }

    @Test
    void sansJetonAucuneModification() throws Exception {
        mvc.perform(activation(1)).andExpect(status().isUnauthorized());
        mvc.perform(creation(7)).andExpect(status().isUnauthorized());
        verifyNoInteractions(service);
    }

    @Test
    void unPharmacienNAgitQueSurSaPharmacie() throws Exception {
        mvc.perform(activation(1).with(role("PHARMACIEN"))).andExpect(status().isOk());
        mvc.perform(activation(2).with(role("PHARMACIEN"))).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").isNotEmpty());
        mvc.perform(fiche(put("/api/pharmacies/1"), 7).with(role("PHARMACIEN"))).andExpect(status().isOk());
        mvc.perform(fiche(put("/api/pharmacies/2"), 7).with(role("PHARMACIEN"))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/pharmacies/2/stocks/5").with(role("PHARMACIEN"))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/pharmacies/2/pieces/5").with(role("PHARMACIEN"))).andExpect(status().isForbidden());
    }

    @Test
    void unPharmacienCreeSeulementPourSonCompte() throws Exception {
        mvc.perform(creation(7).with(role("PHARMACIEN"))).andExpect(status().is2xxSuccessful());
        // le numéro d'un autre compte est ignoré : la pharmacie est à la personne connectée
        mvc.perform(creation(8).with(role("PHARMACIEN"))).andExpect(status().is2xxSuccessful());
        verify(service, times(2)).creer(eq(7L), any());
        mvc.perform(creation(7).with(role("PATIENT"))).andExpect(status().isForbidden());
        mvc.perform(creation(8).with(role("ADMIN"))).andExpect(status().is2xxSuccessful());
        verify(service).creer(eq(8L), any());
    }

    @Test
    void seulLAdministrateurValideEtSupprime() throws Exception {
        mvc.perform(validation().with(role("PHARMACIEN"))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/pharmacies/1").with(role("PHARMACIEN"))).andExpect(status().isForbidden());
        mvc.perform(validation().with(role("ADMIN"))).andExpect(status().isOk());
        mvc.perform(activation(2).with(role("ADMIN"))).andExpect(status().isOk());
    }
}
