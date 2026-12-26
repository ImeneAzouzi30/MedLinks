package tn.esprit.approvisionnement.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@FeignClient(name = "${medicine.service.name}")
public interface MedicineClient {
    @GetMapping("/api/medicines")
    List<MedicineInfo> findAll();

    @GetMapping("/api/medicines/{id}")
    MedicineInfo findById(@PathVariable("id") Long id);

    @GetMapping("/api/medicines/search")
    List<MedicineInfo> search(@RequestParam("name") String name);

    @PostMapping("/api/medicines")
    MedicineInfo create(@RequestBody MedicineCreation medicine);
}