package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.service.HorairesConfig.Horaires;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import java.time.*;

import static org.assertj.core.api.Assertions.assertThat;

class HorairesConfigTest {

    @Test
    void litApplicationProperties() {
        new ApplicationContextRunner()
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withUserConfiguration(HorairesConfig.class)
                .run(c -> {
                    assertThat(c.getBean(Clock.class).getZone()).isEqualTo(ZoneId.of("Africa/Tunis"));
                    assertThat(c.getBean(Horaires.class))
                            .isEqualTo(new Horaires(LocalTime.of(8, 0), LocalTime.of(20, 0), true));
                });
    }
}
