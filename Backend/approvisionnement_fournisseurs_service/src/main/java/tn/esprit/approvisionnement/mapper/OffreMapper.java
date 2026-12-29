package tn.esprit.approvisionnement.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import tn.esprit.approvisionnement.dto.OffreDto;
import tn.esprit.approvisionnement.dto.OffreModificationDto;
import tn.esprit.approvisionnement.entity.Offre;

@Mapper(componentModel = "spring")
public interface OffreMapper {
    @Mapping(target = "fournisseurNom", source = "fournisseur.nom")
    @Mapping(target = "typeFournisseur", source = "fournisseur.type")
    @Mapping(target = "medicamentNom", ignore = true)   // rempli par OffreS
    OffreDto toDto(Offre offre);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "fournisseur", ignore = true)
    @Mapping(target = "medicamentId", ignore = true)    // retrouvé par le nom
    @Mapping(target = "statut", ignore = true)
    @Mapping(target = "version", ignore = true)
    Offre toEntity(OffreDto dto);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "fournisseur", ignore = true)
    @Mapping(target = "medicamentId", ignore = true)    // jamais modifié
    @Mapping(target = "statut", ignore = true)
    @Mapping(target = "version", ignore = true)
    void updateEntity(OffreModificationDto dto, @MappingTarget Offre offre);
}