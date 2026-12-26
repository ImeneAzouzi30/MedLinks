package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.repository.*;
import org.junit.jupiter.api.Test;
import java.time.Clock;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AlerteStockServiceTest {
    private final AlerteStockRepository repo = mock(AlerteStockRepository.class);
    private final StockRepository stocks = mock(StockRepository.class);
    private final AlerteStockService service = new AlerteStockService(repo, stocks, Clock.systemUTC());

    private AlerteStock alerte() {
        AlerteStock a = new AlerteStock();
        a.setId(1L);
        a.setMedicamentId(3L);
        return a;
    }

    @Test
    void uneSeuleAlerteEnAttenteParMedicament() {
        when(repo.findFirstByUserIdAndMedicamentIdAndDateDisponibleIsNull(7L, 3L)).thenReturn(Optional.of(alerte()));
        assertThat(service.creer(new AlerteStockRequest(7L, 3L)).id()).isEqualTo(1L);
        verify(repo, never()).save(any());
    }

    @Test
    void leClientEstPrevenuSeulementQuandUnePharmacieALeMedicament() {
        AlerteStock a = alerte();
        when(repo.medicamentsAttendus()).thenReturn(List.of(3L));
        when(repo.findByMedicamentIdAndDateDisponibleIsNull(3L)).thenReturn(List.of(a));
        service.annoncerLesRetours();
        assertThat(a.getDateDisponible()).isNull();

        Pharmacie p = new Pharmacie();
        p.setNom("Centrale");
        Stock s = new Stock();
        s.setPharmacie(p);
        when(stocks.trouverDisponibles(3L, StatutPharmacie.VALIDEE)).thenReturn(List.of(s));
        service.annoncerLesRetours();
        assertThat(a.getDateDisponible()).isNotNull();
        assertThat(a.getPharmacieNom()).isEqualTo("Centrale");
        assertThat(a.isLue()).isFalse();
        verify(repo, times(1)).saveAll(List.of(a));
    }
}
