package com.medlinks.pharmacyservice.repository;

import com.medlinks.pharmacyservice.entity.BlocageStock;
import com.medlinks.pharmacyservice.dto.StockReserve;
import org.springframework.data.jpa.repository.*;
import java.util.List;

public interface BlocageStockRepository extends JpaRepository<BlocageStock, String> {
    @Query("select new com.medlinks.pharmacyservice.dto.StockReserve(b.medicamentId, sum(b.quantite)) from BlocageStock b "
            + "where b.pharmacieId = :pharmacieId and b.statut = com.medlinks.pharmacyservice.entity.StatutBlocage.BLOQUE "
            + "group by b.medicamentId")
    List<StockReserve> reserves(Long pharmacieId);
}
