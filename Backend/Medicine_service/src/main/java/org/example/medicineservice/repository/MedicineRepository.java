package org.example.medicineservice.repository;


import org.example.medicineservice.entity.Medicine;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {

    List<Medicine> findByNameContainingIgnoreCase(String name);

    List<Medicine> findByActiveIngredientIgnoreCase(String activeIngredient);

    boolean existsByNationalIdIgnoreCase(String nationalId);

    boolean existsByNationalIdIgnoreCaseAndIdNot(String nationalId, Long id);

    boolean existsByNameIgnoreCaseAndDosageIgnoreCaseAndFormIgnoreCase(String name, String dosage, String form);

    boolean existsByNameIgnoreCaseAndDosageIgnoreCaseAndFormIgnoreCaseAndIdNot(String name, String dosage,
                                                                               String form, Long id);
}
