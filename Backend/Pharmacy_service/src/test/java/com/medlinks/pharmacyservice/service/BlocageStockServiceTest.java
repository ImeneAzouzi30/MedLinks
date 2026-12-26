package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.StockReserve;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.event.ReservationEvent;
import com.medlinks.pharmacyservice.exception.ConflictException;
import com.medlinks.pharmacyservice.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class BlocageStockServiceTest {
    private final Map<String, BlocageStock> blocages = new HashMap<>();
    private final BlocageStockRepository blocageRepo = mock(BlocageStockRepository.class);
    private final StockRepository stockRepo = mock(StockRepository.class);
    private final BlocageStockService service = new BlocageStockService(blocageRepo, stockRepo);
    private final Stock stock = new Stock();

    @BeforeEach
    void preparer() {
        stock.setQuantite(5);
        when(stockRepo.verrouiller(1L, 42L)).thenReturn(Optional.of(stock));
        when(blocageRepo.findById(anyString())).thenAnswer(i -> Optional.ofNullable(blocages.get(i.<String>getArgument(0))));
        when(blocageRepo.save(any())).thenAnswer(i -> {
            BlocageStock b = i.getArgument(0);
            blocages.put(b.getCodeReservation(), b);
            return b;
        });
    }

    private String traiter(String type, String code, int quantite) {
        return service.traiter(new ReservationEvent(type, code, 1L, 42L, quantite)).type();
    }

    @Test
    void creationBloqueUneSeuleFoisMemeSiLeMessageEstRejoue() {
        assertThat(traiter("ReservationCreated", "A", 2)).isEqualTo("StockReserved");
        assertThat(traiter("ReservationCreated", "A", 2)).isEqualTo("StockReserved");
        assertThat(stock.getQuantite()).isEqualTo(3);
    }

    @Test
    void stockInsuffisantEstRefuseSansModification() {
        assertThat(traiter("ReservationCreated", "A", 6)).isEqualTo("StockRefused");
        assertThat(traiter("ReservationCancelled", "A", 6)).isEqualTo("StockReleased");
        assertThat(stock.getQuantite()).isEqualTo(5);
    }

    @Test
    void medicamentAbsentEstRefuse() {
        assertThat(service.traiter(new ReservationEvent("ReservationCreated", "A", 1L, 99L, 1)).type())
                .isEqualTo("StockRefused");
    }

    @Test
    void chaqueFinDeReservationRemetEnStockUneSeuleFois() {
        for (String fin : List.of("ReservationRejected", "ReservationCancelled", "ReservationExpired")) {
            traiter("ReservationCreated", fin, 2);
            assertThat(stock.getQuantite()).isEqualTo(3);
            assertThat(traiter(fin, fin, 2)).isEqualTo("StockReleased");
            assertThat(traiter(fin, fin, 2)).isEqualTo("StockReleased");
            assertThat(stock.getQuantite()).isEqualTo(5);
        }
    }

    @Test
    void annulationRecueAvantLaCreationNeBloqueRien() {
        assertThat(traiter("ReservationCancelled", "A", 2)).isEqualTo("StockReleased");
        assertThat(traiter("ReservationCreated", "A", 2)).isEqualTo("StockReleased");
        assertThat(stock.getQuantite()).isEqualTo(5);
    }

    @Test
    void remiseAuClientNeRendPasLesBoites() {
        traiter("ReservationCreated", "A", 2);
        assertThat(traiter("ReservationCollected", "A", 2)).isEqualTo("StockCollected");
        assertThat(traiter("ReservationCollected", "A", 2)).isEqualTo("StockCollected");
        assertThat(blocages.get("A").getStatut()).isEqualTo(StatutBlocage.REMIS);
        traiter("ReservationCancelled", "A", 2);
        assertThat(stock.getQuantite()).isEqualTo(3);
    }

    @Test
    void medicamentReserveNePeutPasEtreRetireDuStock() {
        Pharmacie p = new Pharmacie();
        p.setId(1L);
        stock.setPharmacie(p);
        stock.setMedicamentId(42L);
        when(stockRepo.findByPharmacieId(1L)).thenReturn(List.of(stock));
        when(blocageRepo.reserves(1L)).thenReturn(List.of(new StockReserve(42L, 2)));
        StockService stocks = new StockService(stockRepo, blocageRepo, mock(PharmacieService.class));
        assertThat(stocks.lister(1L, null).get(0).reservees()).isEqualTo(2);
        assertThatThrownBy(() -> stocks.supprimer(1L, 42L)).isInstanceOf(ConflictException.class);
        when(blocageRepo.reserves(1L)).thenReturn(List.of());
        stocks.supprimer(1L, 42L);
        verify(stockRepo).delete(stock);
    }

    @Test
    void evenementInvalideEstRejete() {
        assertThatThrownBy(() -> traiter("Inconnu", "A", 2)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> traiter("ReservationCreated", "A", 0)).isInstanceOf(IllegalArgumentException.class);
        assertThat(stock.getQuantite()).isEqualTo(5);
    }
}
