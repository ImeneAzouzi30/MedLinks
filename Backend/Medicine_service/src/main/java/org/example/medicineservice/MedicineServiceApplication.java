package org.example.medicineservice;

import org.springframework.boot.SpringApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@EnableFeignClients
public class MedicineServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(
                MedicineServiceApplication.class, args
        );
    }
}