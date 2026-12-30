package org.example.medicineservice.repository;


import org.example.medicineservice.entity.Medicine;
import org.example.medicineservice.entity.MedicineAlternative;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MedicineAlternativeRepository extends JpaRepository<MedicineAlternative, Long> {

    List<MedicineAlternative> findByMedicineId(Long medicineId);

    @Query("select a.alternative from MedicineAlternative a where a.medicine.id = :id "
            + "and a.alternative.status = org.example.medicineservice.entity.MedicineStatus.ACTIVE order by a.id")
    List<Medicine> findSubstitutsActifs(@Param("id") Long id);

    Optional<MedicineAlternative> findByMedicineIdAndAlternativeId(Long medicineId, Long alternativeId);

    boolean existsByMedicineIdAndAlternativeId(Long medicineId, Long alternativeId);

    /** Utilisé à la suppression d'un médicament : le retire des listes de substituts des autres. */
    void deleteByAlternativeId(Long alternativeId);
}
