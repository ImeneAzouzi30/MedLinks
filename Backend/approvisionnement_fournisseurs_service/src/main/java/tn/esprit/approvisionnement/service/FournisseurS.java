package tn.esprit.approvisionnement.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.approvisionnement.dto.FournisseurDto;
import tn.esprit.approvisionnement.entity.*;
import tn.esprit.approvisionnement.exception.*;
import tn.esprit.approvisionnement.mapper.FournisseurMapper;
import tn.esprit.approvisionnement.repository.FournisseurRepository;
import tn.esprit.approvisionnement.repository.OffreRepository;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class FournisseurS implements IFournisseur {
    private final FournisseurRepository fr;
    private final OffreRepository or;
    private  final FournisseurMapper mapper;

    @Override
    public FournisseurDto addfournisseur(FournisseurDto dto, Long userId) {
        if (userId != null && fr.existsByUserId(userId))
            throw new ConflictException("Cet utilisateur a déjà un profil fournisseur");

        Fournisseur fournisseur = mapper.toEntity(dto);
        fournisseur.setUserId(userId);
        return mapper.toDto(fr.save(fournisseur));
    }

    @Override
    public List<FournisseurDto> show() {
        return toDtos(fr.findAll());
    }

    @Override
    public List<FournisseurDto> searchByStatut(StatutValidation statut) {
        return toDtos(fr.findByStatut(statut));
    }

    @Override
    public List<FournisseurDto> searchByType(TypeFournisseur type) {
        return toDtos(fr.findByType(type));
    }

    @Override
    public List<FournisseurDto> searchByGouvernorat(String gouvernorat) {
        return toDtos(fr.findByGouvernoratIgnoreCase(gouvernorat));
    }

    @Override
    public List<FournisseurDto> searchByNom(String nom) {
        return toDtos(fr.findByNomContainingIgnoreCase(nom));
    }

    private List<FournisseurDto> toDtos(List<Fournisseur> fournisseurs) {
        return fournisseurs.stream().map(mapper::toDto).toList();
    }

    @Override
    public FournisseurDto updatefournisseur(Long id, FournisseurDto dto) {
        Fournisseur f = findOrThrow(id);
        mapper.updateEntity(dto, f);   // garde id, userId, statut et motifRefus
        return mapper.toDto(fr.save(f));
    }

    @Override
    public FournisseurDto getfournisseurbyid(Long id) {
        Fournisseur f =fr.findById(id).orElseThrow(() -> new NotFoundException("Fournisseur introuvable : " + id));
        return mapper.toDto(f);
    }
    private Fournisseur findOrThrow(Long id) {
        return fr.findById(id)
                .orElseThrow(() -> new NotFoundException("Fournisseur introuvable : " + id));
    }
    @Override
    public FournisseurDto validerfournisseur(Long id, boolean approuve) {
        Fournisseur f = findOrThrow(id);
        if (f.getStatut() != StatutValidation.EN_ATTENTE)
            throw new ConflictException("Ce fournisseur a déjà été traité");

        if (approuve) {
            f.valider();   // motifRefus = null
        } else {
            f.refuser();   // motif rempli automatiquement
        }
        return mapper.toDto(fr.save(f));
    }
    @Override
    public void deletefournisseur(Long id) {
        fr.deleteById(id);
    }
    @Override
    public FournisseurDto getByUserId(Long userId) {
        return fr.findByUserId(userId)
                .map(mapper::toDto)
                .orElseThrow(() -> new NotFoundException("Aucun profil fournisseur"));
    }
}