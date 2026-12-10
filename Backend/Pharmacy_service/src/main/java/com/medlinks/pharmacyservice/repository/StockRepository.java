package com.medlinks.pharmacyservice.repository;

import com.medlinks.pharmacyservice.entity.Stock;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface StockRepository extends JpaRepository<Stock, Long> {
    List<Stock> findByPharmacieId(Long pharmacieId);
    Optional<Stock> findByPharmacieIdAndMedicamentId(Long pharmacieId, Long medicamentId);
    boolean existsByPharmacieIdAndMedicamentId(Long pharmacieId, Long medicamentId);
    void deleteByPharmacieId(Long pharmacieId);
}