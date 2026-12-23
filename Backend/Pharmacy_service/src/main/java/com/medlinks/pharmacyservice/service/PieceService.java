package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.PieceResponse;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.exception.*;
import com.medlinks.pharmacyservice.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.*;

@Service
@Slf4j
public class PieceService {
    private final PieceRepository repo;
    private final PharmacieRepository pharmacies;
    private final Clock horloge;
    private final Path dossier;

    public PieceService(PieceRepository repo, PharmacieRepository pharmacies, Clock horloge,
                        @Value("${pieces.dossier}") String dossier) {
        this.repo = repo;
        this.pharmacies = pharmacies;
        this.horloge = horloge;
        this.dossier = Path.of(dossier).toAbsolutePath();
    }

    public record Contenu(String nom, String format, byte[] octets) {}

    public List<PieceResponse> lister(Long pharmacieId) {
        return repo.findByPharmacieIdOrderByType(pharmacieId).stream().map(this::toResponse).toList();
    }

    public boolean completes(Long pharmacieId) {
        return repo.findByPharmacieIdOrderByType(pharmacieId).size() == TypePiece.values().length;
    }

    public Contenu lire(Long pharmacieId, Long id) {
        PieceJustificative p = trouver(pharmacieId, id);
        try {
            return new Contenu(p.getNom(), p.getFormat(), Files.readAllBytes(dossier.resolve(p.getFichier())));
        } catch (NoSuchFileException e) {
            throw new NotFoundException("Le fichier de cette pièce est absent du serveur");
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    // une nouvelle pièce remplace celle du même type
    public PieceResponse deposer(Long pharmacieId, TypePiece type, String nom, byte[] octets) {
        String format = format(octets);
        PieceJustificative p = repo.findByPharmacieIdAndType(pharmacieId, type).orElse(null);
        verifierModifiable(pharmacieId, p != null);
        String ancien = p == null ? null : p.getFichier();
        if (p == null) p = new PieceJustificative();
        p.setPharmacieId(pharmacieId);
        p.setType(type);
        p.setNom(nomAffichable(nom));
        p.setFichier(UUID.randomUUID().toString());
        p.setFormat(format);
        p.setTaille(octets.length);
        p.setDateDepot(LocalDateTime.now(horloge));
        try {
            Files.createDirectories(dossier);
            Files.write(dossier.resolve(p.getFichier()), octets);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        p = repo.save(p);
        effacer(ancien);
        return toResponse(p);
    }

    public void retirer(Long pharmacieId, Long id) {
        PieceJustificative p = trouver(pharmacieId, id);
        verifierModifiable(pharmacieId, true);
        repo.delete(p);
        effacer(p.getFichier());
    }

    public void supprimer(Long pharmacieId) {
        List<PieceJustificative> pieces = repo.findByPharmacieIdOrderByType(pharmacieId);
        repo.deleteAll(pieces);
        pieces.forEach(p -> effacer(p.getFichier()));
    }

    // une pièce vérifiée ne change plus ; une pièce manquante peut toujours être ajoutée
    private void verifierModifiable(Long pharmacieId, boolean dejaDeposee) {
        Pharmacie pharmacie = pharmacies.findById(pharmacieId)
                .orElseThrow(() -> new NotFoundException("Pharmacie introuvable : " + pharmacieId));
        if (dejaDeposee && pharmacie.getStatut() == StatutPharmacie.VALIDEE)
            throw new ConflictException("Cette pièce a déjà été vérifiée, elle ne peut plus changer");
    }

    // le contenu fait foi, pas l'extension ni le type annoncé par le navigateur
    private String format(byte[] o) {
        if (commence(o, "%PDF-".getBytes(StandardCharsets.US_ASCII))) return "application/pdf";
        if (commence(o, new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF})) return "image/jpeg";
        if (commence(o, new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A})) return "image/png";
        throw new IllegalArgumentException("Le fichier doit être un PDF, une image JPEG ou PNG");
    }

    private boolean commence(byte[] octets, byte[] debut) {
        return octets.length > debut.length && Arrays.equals(octets, 0, debut.length, debut, 0, debut.length);
    }

    private String nomAffichable(String nom) {
        String n = nom == null ? "" : nom.replaceAll(".*[/\\\\]", "").replaceAll("\\p{Cntrl}", "").trim();
        if (n.isEmpty()) return "document";
        return n.length() > 200 ? n.substring(n.length() - 200) : n;
    }

    private void effacer(String fichier) {
        if (fichier == null) return;
        try {
            Files.deleteIfExists(dossier.resolve(fichier));
        } catch (IOException e) {
            log.warn("Pièce non effacée du disque : {}", fichier, e);
        }
    }

    private PieceJustificative trouver(Long pharmacieId, Long id) {
        return repo.findByIdAndPharmacieId(id, pharmacieId)
                .orElseThrow(() -> new NotFoundException("Pièce introuvable : " + id));
    }

    private PieceResponse toResponse(PieceJustificative p) {
        return new PieceResponse(p.getId(), p.getType(), p.getNom(), p.getFormat(), p.getTaille(), p.getDateDepot());
    }
}
