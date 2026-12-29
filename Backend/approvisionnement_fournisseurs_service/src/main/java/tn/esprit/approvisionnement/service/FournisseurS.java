package tn.esprit.approvisionnement.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.approvisionnement.dto.FournisseurDto;
import tn.esprit.approvisionnement.entity.Fournisseur;
import tn.esprit.approvisionnement.entity.StatutValidation;
import tn.esprit.approvisionnement.entity.TypeFournisseur;
import tn.esprit.approvisionnement.exception.ConflictException;
import tn.esprit.approvisionnement.exception.NotFoundException;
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
    private final FournisseurMapper mapper;

    // ---------- profil du fournisseur connecté ----------

    @Override
    public FournisseurDto addfournisseur(FournisseurDto dto, String userId) {
        if (fr.existsByUserId(userId))
            throw new ConflictException("Vous avez déjà un profil fournisseur");
        verifierNomLibre(dto.getNom());

        Fournisseur f = mapper.toEntity(dto);
        f.setUserId(userId);
        return mapper.toDto(fr.save(f));
    }

    @Override
    public FournisseurDto getByUserId(String userId) {
        return mapper.toDto(monProfil(userId));
    }

    @Override
    public FournisseurDto updatefournisseur(FournisseurDto dto, String userId) {
        Fournisseur f = monProfil(userId);
        if (!f.getNom().equalsIgnoreCase(dto.getNom()))
            verifierNomLibre(dto.getNom());
        mapper.updateEntity(dto, f);   // garde id, userId, statut et motifRefus
        return mapper.toDto(fr.save(f));
    }

    @Override
    public void deletefournisseur(String userId) {
        Fournisseur f = monProfil(userId);
        or.deleteAll(or.findByFournisseurId(f.getId()));   // les offres d'abord
        fr.delete(f);
    }

    // ---------- liste et recherches ----------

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

    // ---------- administrateur ----------

    @Override
    public FournisseurDto validerfournisseur(String nom) {
        Fournisseur f = parNom(nom);
        if (f.getStatut() == StatutValidation.VALIDE)
            throw new ConflictException("Ce fournisseur est déjà validé");
        f.valider();
        return mapper.toDto(fr.save(f));
    }

    @Override
    public FournisseurDto desactiverfournisseur(String nom) {
        Fournisseur f = parNom(nom);
        if (f.getStatut() == StatutValidation.REFUS)
            throw new ConflictException("Ce fournisseur est déjà désactivé");
        f.refuser();   // motif rempli automatiquement
        return mapper.toDto(fr.save(f));
    }

    // ---------- outils ----------

    private Fournisseur monProfil(String userId) {
        return fr.findByUserId(userId)
                .orElseThrow(() -> new NotFoundException("Aucun profil fournisseur"));
    }

    private Fournisseur parNom(String nom) {
        List<Fournisseur> trouves = fr.findByNomIgnoreCase(nom.trim());
        if (trouves.isEmpty())
            throw new NotFoundException("Fournisseur introuvable : " + nom);
        if (trouves.size() > 1)
            throw new ConflictException("Plusieurs fournisseurs portent ce nom : " + nom);
        return trouves.get(0);
    }

    private void verifierNomLibre(String nom) {
        if (fr.existsByNomIgnoreCase(nom))
            throw new ConflictException("Ce nom de fournisseur est déjà utilisé");
    }

    private List<FournisseurDto> toDtos(List<Fournisseur> fournisseurs) {
        return fournisseurs.stream().map(mapper::toDto).toList();
    }
}