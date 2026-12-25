package com.medlinks.pharmacyservice.repository;

import com.medlinks.pharmacyservice.dto.DemandeStockResponse;
import com.medlinks.pharmacyservice.entity.AlerteStock;
import org.springframework.data.jpa.repository.*;
import java.util.List;
import java.util.Optional;

public interface AlerteStockRepository extends JpaRepository<AlerteStock, Long> {
    List<AlerteStock> findTop100ByUserIdOrderByIdDesc(Long userId);
    Optional<AlerteStock> findFirstByUserIdAndMedicamentIdAndDateDisponibleIsNull(Long userId, Long medicamentId);
    List<AlerteStock> findByMedicamentIdAndDateDisponibleIsNull(Long medicamentId);

    void deleteByMedicamentId(Long medicamentId);

    @Query("select new com.medlinks.pharmacyservice.dto.DemandeStockResponse(a.medicamentId, count(a)) from AlerteStock a "
            + "where a.dateDisponible is null group by a.medicamentId order by count(a) desc, a.medicamentId")
    List<DemandeStockResponse> compterDemandes();

    @Query("select distinct a.medicamentId from AlerteStock a where a.dateDisponible is null")
    List<Long> medicamentsAttendus();
}
