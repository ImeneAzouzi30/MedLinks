package com.medlinks.pharmacyservice;

import com.medlinks.pharmacyservice.repository.StockRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = "spring.rabbitmq.listener.simple.auto-startup=false")
class PharmacyServiceApplicationTests {

    @Autowired
    private StockRepository stockRepo;

    @Test
    void contextLoads() {
    }

    // lecture seule : vérifie que la base accepte la syntaxe du verrou
    @Test
    @Transactional
    void verrouDuStockAccepteParLaBase() {
        assertThat(stockRepo.verrouiller(-1L, -1L)).isEmpty();
    }

}
