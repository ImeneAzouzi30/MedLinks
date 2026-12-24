package com.medlinks.pharmacyservice;

import com.medlinks.pharmacyservice.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = {"spring.rabbitmq.listener.simple.auto-startup=false", "eureka.client.register-with-eureka=false"})
class PharmacyServiceApplicationTests {

    @Autowired
    private StockRepository stockRepo;

    @Autowired
    private BlocageStockRepository blocageRepo;

    @Test
    void sommeDesBoitesMisesDeCoteAccepteeParLaBase() {
        assertThat(blocageRepo.reserves(-1L)).isEmpty();
    }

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
