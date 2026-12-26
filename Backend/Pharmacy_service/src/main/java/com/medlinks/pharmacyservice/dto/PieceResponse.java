package com.medlinks.pharmacyservice.dto;

import com.medlinks.pharmacyservice.entity.TypePiece;
import java.time.LocalDateTime;

public record PieceResponse(Long id, TypePiece type, String nom, String format, long taille, LocalDateTime dateDepot) {}
