package com.medlinks.reservationservice.controller;

import com.medlinks.reservationservice.exception.*;
import com.medlinks.reservationservice.service.AccesReservation;
import com.medlinks.reservationservice.service.ReservationService;
import org.junit.jupiter.api.Test;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ReservationControllerTest {
    private static final String VALIDE = "{\"userId\":7,\"pharmacieId\":5,\"medicamentId\":42,\"quantite\":1}";

    private final ReservationService service = mock(ReservationService.class);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new ReservationController(service, mock(AccesReservation.class)))
            .setControllerAdvice(new GlobalExceptionHandler()).build();

    private ResultActions creer(String corps) throws Exception {
        return mvc.perform(post("/api/reservations").contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    @Test
    void codesDeLaCreation() throws Exception {
        creer(VALIDE).andExpect(status().isCreated());
        creer(VALIDE.replace("\"quantite\":1", "\"quantite\":0")).andExpect(status().isBadRequest());
        creer(VALIDE.replace("\"userId\":7,", "")).andExpect(status().isBadRequest());
        when(service.creer(any())).thenThrow(new ConflictException("Stock insuffisant"));
        creer(VALIDE).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Stock insuffisant"));
        reset(service);
        when(service.creer(any())).thenThrow(new ServiceIndisponibleException("indisponible"));
        creer(VALIDE).andExpect(status().isServiceUnavailable());
    }

    @Test
    void panierVideOuLigneInvalideRefuse() throws Exception {
        for (String lignes : new String[]{"[]", "[{\"medicamentId\":1,\"quantite\":0}]", "[{\"quantite\":1}]"})
            mvc.perform(post("/api/reservations/panier").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"userId\":7,\"pharmacieId\":5,\"lignes\":" + lignes + "}"))
                    .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }

    @Test
    void annulationRenvoie204PuisLesErreurs() throws Exception {
        mvc.perform(delete("/api/reservations/1")).andExpect(status().isNoContent());
        doThrow(new NotFoundException("absente")).when(service).annuler(1L);
        mvc.perform(delete("/api/reservations/1")).andExpect(status().isNotFound());
        doThrow(new OptimisticLockingFailureException("x")).when(service).annuler(1L);
        mvc.perform(delete("/api/reservations/1")).andExpect(status().isConflict());
    }
}
