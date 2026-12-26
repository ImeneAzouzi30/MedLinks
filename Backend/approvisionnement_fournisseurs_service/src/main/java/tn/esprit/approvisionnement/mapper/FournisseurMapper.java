package tn.esprit.approvisionnement.mapper;


import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import tn.esprit.approvisionnement.dto.FournisseurDto;
import tn.esprit.approvisionnement.entity.Fournisseur;

@Mapper(componentModel = "spring")

public interface FournisseurMapper {
    FournisseurDto toDto(Fournisseur fournisseur);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "userId", ignore = true)
    @Mapping(target = "statut", ignore = true)
    @Mapping(target = "motifRefus", ignore = true)
    Fournisseur toEntity(FournisseurDto dto);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "userId", ignore = true)
    @Mapping(target = "statut", ignore = true)
    @Mapping(target = "motifRefus", ignore = true)
    void updateEntity(FournisseurDto dto, @MappingTarget Fournisseur fournisseur);

}
