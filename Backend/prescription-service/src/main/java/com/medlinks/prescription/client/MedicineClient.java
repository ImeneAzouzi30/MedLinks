package com.medlinks.prescription.client;

import com.medlinks.prescription.dto.MedicineDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "medicine-service", configuration = com.medlinks.prescription.config.FeignClientConfig.class)
public interface MedicineClient {

    @GetMapping("/api/medicines/{id}")
    MedicineDto getMedicineById(@PathVariable("id") Long id);
}
