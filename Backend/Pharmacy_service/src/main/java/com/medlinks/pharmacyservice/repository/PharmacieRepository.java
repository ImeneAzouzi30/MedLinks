package com.medlinks.pharmacyservice.repository;

import com.medlinks.pharmacyservice.entity.Pharmacie;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PharmacieRepository extends JpaRepository<Pharmacie, Long> {
    boolean existsByProprietaireId(Long proprietaireId);
    boolean existsByNumeroOrdre(String numeroOrdre);
    boolean existsByNumeroOrdreAndIdNot(String numeroOrdre, Long id);
}