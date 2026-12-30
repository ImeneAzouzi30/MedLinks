package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.exception.ServiceIndisponibleException;
import feign.FeignException;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class CompteClientTest {
    private final UserFeign users = mock(UserFeign.class);
    private final CompteClient client = new CompteClient(users);
    private final Jwt jeton = Jwt.withTokenValue("t").header("alg", "none").subject("abc").build();

    @Test
    void serviceArrete() {
        when(users.compte(any(), anyLong())).thenThrow(mock(FeignException.ServiceUnavailable.class));
        when(users.comptes(any())).thenThrow(mock(FeignException.ServiceUnavailable.class));
        assertThrows(ServiceIndisponibleException.class, () -> client.estLeCompte(jeton, 7L));
        assertThrows(ServiceIndisponibleException.class, () -> client.verifierPharmacien(jeton, 7L));
    }

    @Test
    void compteDUnAutre() {
        when(users.compte(any(), anyLong())).thenThrow(mock(FeignException.Forbidden.class));
        assertFalse(client.estLeCompte(jeton, 8L));
    }

    @Test
    void leCompteEstDemandeUneSeuleFois() {
        assertTrue(client.estLeCompte(jeton, 7L));
        assertTrue(client.estLeCompte(jeton, 7L));
        assertFalse(client.estLeCompte(jeton, 8L));
        verify(users, times(1)).compte("Bearer t", 7L);
    }

    @Test
    void leNumeroVientDuCompteConnecte() {
        when(users.moi("Bearer t")).thenReturn(new UserFeign.Compte(7L, "PATIENT"));
        assertEquals(7L, client.moi(jeton));
        assertEquals(7L, client.moi(jeton));
        verify(users, times(1)).moi("Bearer t");
        assertFalse(client.estLeCompte(jeton, 8L));
    }

    @Test
    void leProprietaireDoitEtrePharmacien() {
        when(users.comptes("Bearer t")).thenReturn(List.of(new UserFeign.Compte(7L, "PHARMACIEN"), new UserFeign.Compte(8L, "PATIENT")));
        assertDoesNotThrow(() -> client.verifierPharmacien(jeton, 7L));
        assertThrows(IllegalArgumentException.class, () -> client.verifierPharmacien(jeton, 8L));
    }
}
