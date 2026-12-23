package com.medlinks.pharmacyservice.repository;

import com.medlinks.pharmacyservice.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PieceRepository extends JpaRepository<PieceJustificative, Long> {
    List<PieceJustificative> findByPharmacieIdOrderByType(Long pharmacieId);
    Optional<PieceJustificative> findByPharmacieIdAndType(Long pharmacieId, TypePiece type);
    Optional<PieceJustificative> findByIdAndPharmacieId(Long id, Long pharmacieId);
}
