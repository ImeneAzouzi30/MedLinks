package com.medlinks.pharmacyservice.repository;

import com.medlinks.pharmacyservice.entity.Stock;
import com.medlinks.pharmacyservice.entity.StatutPharmacie;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface StockRepository extends JpaRepository<Stock, Long> {
    List<Stock> findByPharmacieId(Long pharmacieId);
    Optional<Stock> findByPharmacieIdAndMedicamentId(Long pharmacieId, Long medicamentId);
    boolean existsByPharmacieIdAndMedicamentId(Long pharmacieId, Long medicamentId);
    void deleteByPharmacieId(Long pharmacieId);
    void deleteByMedicamentId(Long medicamentId);
    List<Stock> findByMedicamentId(Long medicamentId);

    // verrou : évite que deux modifications simultanées du même stock s'écrasent
    // SQL natif : @Lock génère « for update of », refusé par MariaDB (XAMPP)
    @Query(value = "select * from stock where pharmacie_id = :pharmacieId and medicament_id = :medicamentId for update",
            nativeQuery = true)
    Optional<Stock> verrouiller(Long pharmacieId, Long medicamentId);

    @Query("select s from Stock s join fetch s.pharmacie p where s.medicamentId = :medicamentId "
            + "and s.quantite > 0 and p.statut = :statut and p.actif = true order by p.nom")
    List<Stock> trouverDisponibles(Long medicamentId, StatutPharmacie statut);
}