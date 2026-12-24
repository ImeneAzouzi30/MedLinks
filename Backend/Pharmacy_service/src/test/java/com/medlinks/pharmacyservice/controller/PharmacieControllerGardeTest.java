package com.medlinks.pharmacyservice.controller;

import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.exception.GlobalExceptionHandler;
import com.medlinks.pharmacyservice.repository.*;
import com.medlinks.pharmacyservice.service.*;
import com.medlinks.pharmacyservice.service.HorairesConfig.Horaires;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.context.ApplicationEventPublisher;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.time.*;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class PharmacieControllerGardeTest {
    private final PharmacieRepository repo = mock(PharmacieRepository.class);
    private MockMvc mvc;

    @BeforeEach
    void preparer() {
        when(repo.findById(1L)).thenReturn(Optional.of(pharmacie(1L, TypePharmacie.JOUR)));
        when(repo.findById(2L)).thenReturn(Optional.of(pharmacie(2L, TypePharmacie.NUIT)));
        when(repo.save(any(Pharmacie.class))).thenAnswer(i -> i.getArgument(0));

        // 10h à Tunis (UTC+1)
        Clock horloge = Clock.fixed(Instant.parse("2026-12-23T09:00:00Z"), ZoneId.of("Africa/Tunis"));
        GardeService garde = new GardeService(horloge, new Horaires(LocalTime.of(8, 0), LocalTime.of(20, 0), true));
        PharmacieService service = new PharmacieService(repo, mock(StockRepository.class), garde,
                mock(NotificationService.class), mock(PieceService.class),
                mock(ApplicationEventPublisher.class), horloge);
        mvc = MockMvcBuilders.standaloneSetup(new PharmacieController(service, mock(AccesPharmacie.class)))
                .setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private Pharmacie pharmacie(Long id, TypePharmacie type) {
        Pharmacie p = new Pharmacie();
        p.setId(id);
        p.setTypePharmacie(type);
        return p;
    }

    private ResultActions patchGarde(long id, String corps) throws Exception {
        return mvc.perform(patch("/api/pharmacies/{id}/garde", id)
                .contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    @Test
    void activationRenvoie200() throws Exception {
        patchGarde(1, "{\"gardeActive\":true}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.typePharmacie").value("JOUR"))
                .andExpect(jsonPath("$.gardeActive").value(true))
                .andExpect(jsonPath("$.gardeExpireLe").value("2026-12-23T20:00:00"))
                .andExpect(jsonPath("$.libelle").value("Pharmacie de garde, 8h à 20h"));
    }

    @Test
    void pharmacieDeNuitRenvoie400() throws Exception {
        patchGarde(2, "{\"gardeActive\":true}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Une pharmacie de nuit n'a pas de garde à activer"));
    }

    @Test
    void corpsSansGardeActiveRenvoie400() throws Exception {
        patchGarde(1, "{}").andExpect(status().isBadRequest());
    }

    @Test
    void pharmacieInconnueRenvoie404() throws Exception {
        patchGarde(99, "{\"gardeActive\":true}").andExpect(status().isNotFound());
    }

    @Test
    void telephoneInvalideRenvoie400() throws Exception {
        mvc.perform(post("/api/pharmacies").contentType(MediaType.APPLICATION_JSON).content("""
                {"nom":"A","adresse":"B","ville":"Tunis","telephone":"123","latitude":36.8,"longitude":10.2,
                 "typePharmacie":"JOUR","proprietaireId":7,"pharmacien":{"nom":"T","prenom":"S",
                 "email":"s@exemple.tn","telephone":"+216 20 000 000","numeroOrdre":"T-1"}}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("telephone : le numéro doit avoir 8 chiffres"));
    }

    @Test
    void creationSansTypeRenvoie400() throws Exception {
        mvc.perform(post("/api/pharmacies").contentType(MediaType.APPLICATION_JSON).content("""
                {"nom":"A","adresse":"B","ville":"Tunis","latitude":36.8,"longitude":10.2,"proprietaireId":7}"""))
                .andExpect(status().isBadRequest());
    }
}
