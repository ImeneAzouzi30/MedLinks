package org.example.medicineservice;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "eureka.client.register-with-eureka=false")
class MedicineServiceApplicationTests {

    @Test
    void contextLoads() {
    }

}
