package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.repository.*;
import com.medlinks.pharmacyservice.service.HorairesConfig.Horaires;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import java.time.*;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PharmacieGardeTest {
    private static final ZoneId TUNIS = ZoneId.of("Africa/Tunis");
    private static final LocalDate JOUR_J = LocalDate.of(2026, 12, 23);

    private final PharmacieRepository repo = mock(PharmacieRepository.class);
    private final Pharmacie pharmacie = new Pharmacie();

    @BeforeEach
    void preparer() {
        pharmacie.setId(1L);
        pharmacie.setVille("Tunis");
        pharmacie.setTypePharmacie(TypePharmacie.JOUR);
        when(repo.findById(1L)).thenReturn(Optional.of(pharmacie));
        when(repo.findAll()).thenReturn(List.of(pharmacie));
        when(repo.save(any(Pharmacie.class))).thenAnswer(i -> i.getArgument(0));
    }

    private PharmacieService service(LocalDateTime maintenant, boolean expirationAuto) {
        Clock horloge = Clock.fixed(maintenant.atZone(TUNIS).toInstant(), TUNIS);
        Horaires horaires = new Horaires(LocalTime.of(8, 0), LocalTime.of(20, 0), expirationAuto);
        return new PharmacieService(repo, mock(StockRepository.class), new GardeService(horloge, horaires),
                mock(NotificationService.class), mock(PieceService.class),
                mock(ApplicationEventPublisher.class), horloge);
    }

    private PharmacieService a(int heure) { return service(JOUR_J.atTime(heure, 0), true); }

    private PharmacieRequest requete(TypePharmacie type) {
        return new PharmacieRequest("Centrale", "1 rue A", "Tunis", null, 36.8, 10.2, type, 7L,
                new PharmacienRequest("Trabelsi", "Sami", "sami@exemple.tn", "20 000 000", "T-100"), null, null, null);
    }

    private boolean ouverte(LocalDateTime quand) { return service(quand, true).get(1L).ouverte(); }

    private LocalDateTime echeance(LocalDateTime quand) { return service(quand, true).echeance(1L, Duration.ofHours(3)).date(); }

    @Test
    void echeanceNeCompteQueLesHeuresDOuverture() {
        assertThat(echeance(JOUR_J.atTime(12, 0))).isEqualTo(JOUR_J.atTime(15, 0));
        assertThat(echeance(JOUR_J.atTime(22, 0))).isEqualTo(JOUR_J.plusDays(1).atTime(11, 0));
        assertThat(echeance(JOUR_J.atTime(19, 0))).isEqualTo(JOUR_J.plusDays(1).atTime(10, 0));
        // le 24 décembre 2026 est un jeudi
        pharmacie.setJourRepos(DayOfWeek.THURSDAY);
        assertThat(echeance(JOUR_J.atTime(22, 0))).isEqualTo(JOUR_J.plusDays(2).atTime(11, 0));
        pharmacie.setJourRepos(null);
        pharmacie.setTypePharmacie(TypePharmacie.NUIT);
        assertThat(echeance(JOUR_J.atTime(23, 0))).isEqualTo(JOUR_J.plusDays(1).atTime(2, 0));
        assertThat(echeance(JOUR_J.atTime(7, 0))).isEqualTo(JOUR_J.atTime(22, 0));
        assertThatThrownBy(() -> service(JOUR_J.atTime(9, 0), true).echeance(1L, Duration.ZERO))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void ouverteSelonLesHorairesDuTypeOuDeLaPharmacie() {
        assertThat(ouverte(JOUR_J.atTime(8, 0))).isTrue();
        assertThat(ouverte(JOUR_J.atTime(20, 0))).isFalse();
        pharmacie.setHeureOuverture(LocalTime.of(9, 30));
        pharmacie.setHeureFermeture(LocalTime.of(19, 0));
        assertThat(ouverte(JOUR_J.atTime(9, 0))).isFalse();
        assertThat(ouverte(JOUR_J.atTime(9, 30))).isTrue();
        // le 23 décembre 2026 est un mercredi
        pharmacie.setJourRepos(DayOfWeek.WEDNESDAY);
        assertThat(ouverte(JOUR_J.atTime(12, 0))).isFalse();
        assertThat(ouverte(JOUR_J.plusDays(1).atTime(12, 0))).isTrue();
        // la garde l'emporte sur le jour de repos
        a(9).changerGarde(1L, new GardeRequest(true));
        assertThat(ouverte(JOUR_J.atTime(12, 0))).isTrue();
    }

    @Test
    void laNuitDuJourDeReposSeTermineLeLendemainMatin() {
        pharmacie.setTypePharmacie(TypePharmacie.NUIT);
        assertThat(ouverte(JOUR_J.atTime(23, 0))).isTrue();
        assertThat(ouverte(JOUR_J.atTime(12, 0))).isFalse();
        pharmacie.setJourRepos(DayOfWeek.WEDNESDAY);
        assertThat(ouverte(JOUR_J.atTime(2, 0))).isTrue();
        assertThat(ouverte(JOUR_J.atTime(23, 0))).isFalse();
        assertThat(ouverte(JOUR_J.plusDays(1).atTime(2, 0))).isFalse();
    }

    @Test
    void jourActiveeA10hExpireLeJourMemeA20h() {
        PharmacieResponse r = a(10).changerGarde(1L, new GardeRequest(true));
        assertThat(r.gardeActive()).isTrue();
        assertThat(r.gardeExpireLe()).isEqualTo(JOUR_J.atTime(20, 0));
        assertThat(r.libelle()).isEqualTo("Pharmacie de garde, 8h à 20h");
    }

    @Test
    void jourActiveeA21hExpireLeLendemainA20h() {
        PharmacieResponse r = a(21).changerGarde(1L, new GardeRequest(true));
        assertThat(r.gardeActive()).isTrue();
        assertThat(r.gardeExpireLe()).isEqualTo(JOUR_J.plusDays(1).atTime(20, 0));
    }

    @Test
    void jourActiveeA20hPileExpireLeLendemain() {
        PharmacieResponse r = a(20).changerGarde(1L, new GardeRequest(true));
        assertThat(r.gardeActive()).isTrue();
        assertThat(r.gardeExpireLe()).isEqualTo(JOUR_J.plusDays(1).atTime(20, 0));
    }

    @Test
    void lectureApresExpirationRenvoieFalse() {
        a(10).changerGarde(1L, new GardeRequest(true));
        assertThat(a(19).get(1L).gardeActive()).isTrue();

        PharmacieResponse r = a(20).get(1L);
        assertThat(r.gardeActive()).isFalse();
        assertThat(r.libelle()).isEmpty();
        // calculée à la lecture : la valeur en base ne change pas
        assertThat(pharmacie.isGardeActive()).isTrue();
        verify(repo, times(1)).save(any());
    }

    @Test
    void nuitRefuseLaGarde() {
        pharmacie.setTypePharmacie(TypePharmacie.NUIT);
        assertThatThrownBy(() -> a(10).changerGarde(1L, new GardeRequest(true)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Une pharmacie de nuit n'a pas de garde à activer");
        verify(repo, never()).save(any());

        PharmacieResponse r = a(10).get(1L);
        assertThat(r.gardeActive()).isFalse();
        assertThat(r.libelle()).isEqualTo("Pharmacie de nuit, 20h à 8h");
    }

    @Test
    void changementDeTypeRemetLaGardeAZero() {
        a(10).changerGarde(1L, new GardeRequest(true));
        a(11).modifier(1L, requete(TypePharmacie.NUIT));
        assertThat(pharmacie.isGardeActive()).isFalse();
        assertThat(pharmacie.getGardeExpireLe()).isNull();

        // le retour en JOUR ne réactive pas l'ancienne garde
        assertThat(a(12).modifier(1L, requete(TypePharmacie.JOUR)).gardeActive()).isFalse();
    }

    @Test
    void modificationSansChangementDeTypeConserveLaGarde() {
        a(10).changerGarde(1L, new GardeRequest(true));
        PharmacieResponse r = a(11).modifier(1L, requete(TypePharmacie.JOUR));
        assertThat(r.gardeActive()).isTrue();
        assertThat(r.gardeExpireLe()).isEqualTo(JOUR_J.atTime(20, 0));
    }

    @Test
    void sansExpirationAutoLaGardeResteActive() {
        PharmacieResponse r = service(JOUR_J.atTime(10, 0), false).changerGarde(1L, new GardeRequest(true));
        assertThat(r.gardeActive()).isTrue();
        assertThat(r.gardeExpireLe()).isNull();
        assertThat(service(JOUR_J.plusDays(5).atTime(23, 0), false).get(1L).gardeActive()).isTrue();
    }

    @Test
    void desactivationManuelle() {
        a(10).changerGarde(1L, new GardeRequest(true));
        PharmacieResponse r = a(11).changerGarde(1L, new GardeRequest(false));
        assertThat(r.gardeActive()).isFalse();
        assertThat(r.gardeExpireLe()).isNull();
        assertThat(r.libelle()).isEmpty();
    }

    @Test
    void filtresUtilisentLaGardeEffective() {
        a(10).changerGarde(1L, new GardeRequest(true));
        assertThat(a(11).lister(null, null, true, null, null)).hasSize(1);
        assertThat(a(21).lister(null, null, true, null, null)).isEmpty();
        assertThat(a(21).lister(null, null, false, null, null)).hasSize(1);
        assertThat(a(11).lister(null, TypePharmacie.JOUR, null, null, null)).hasSize(1);
        assertThat(a(11).lister(null, TypePharmacie.NUIT, null, null, null)).isEmpty();
    }
}
