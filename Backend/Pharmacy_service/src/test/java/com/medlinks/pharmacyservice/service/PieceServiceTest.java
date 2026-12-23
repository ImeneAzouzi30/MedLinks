package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.PieceResponse;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.exception.ConflictException;
import com.medlinks.pharmacyservice.repository.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import java.io.IOException;
import java.nio.file.*;
import java.time.Clock;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PieceServiceTest {
    private static final byte[] PDF = "%PDF-1.7 contenu".getBytes();

    @TempDir Path dossier;
    private final PieceRepository repo = mock(PieceRepository.class);
    private final PharmacieRepository pharmacies = mock(PharmacieRepository.class);
    private final Pharmacie pharmacie = new Pharmacie();
    private PieceService service;
    private PieceJustificative enBase;

    @BeforeEach
    void preparer() {
        service = new PieceService(repo, pharmacies, Clock.systemUTC(), dossier.toString());
        when(pharmacies.findById(1L)).thenReturn(Optional.of(pharmacie));
        when(repo.save(any())).thenAnswer(i -> {
            enBase = i.getArgument(0);
            enBase.setId(4L);
            return enBase;
        });
        when(repo.findByPharmacieIdAndType(1L, TypePiece.DIPLOME)).thenAnswer(i -> Optional.ofNullable(enBase));
        when(repo.findByIdAndPharmacieId(4L, 1L)).thenAnswer(i -> Optional.ofNullable(enBase));
    }

    private long fichiers() throws IOException {
        try (var liste = Files.list(dossier)) { return liste.count(); }
    }

    @Test
    void leFichierEstEnregistreSousUnNomAleatoirePuisRemplace() throws IOException {
        PieceResponse r = service.deposer(1L, TypePiece.DIPLOME, "..\\..\\diplôme.pdf", PDF);
        assertThat(r.nom()).isEqualTo("diplôme.pdf");
        assertThat(r.format()).isEqualTo("application/pdf");
        assertThat(service.lire(1L, 4L).octets()).isEqualTo(PDF);
        service.deposer(1L, TypePiece.DIPLOME, "diplome2.pdf", PDF);
        assertThat(fichiers()).isEqualTo(1);
        service.retirer(1L, 4L);
        assertThat(fichiers()).isZero();
    }

    @Test
    void leContenuFaitFoiPasLExtension() throws IOException {
        assertThatThrownBy(() -> service.deposer(1L, TypePiece.DIPLOME, "diplome.pdf", "<script>".getBytes()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(fichiers()).isZero();
    }

    @Test
    void unePieceVerifieeNeChangePlus() {
        pharmacie.setStatut(StatutPharmacie.VALIDEE);
        service.deposer(1L, TypePiece.DIPLOME, "diplome.pdf", PDF);
        assertThatThrownBy(() -> service.deposer(1L, TypePiece.DIPLOME, "autre.pdf", PDF)).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.retirer(1L, 4L)).isInstanceOf(ConflictException.class);
    }
}
