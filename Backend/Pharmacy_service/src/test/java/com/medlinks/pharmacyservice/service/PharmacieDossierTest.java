package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.event.DecisionPrise;
import com.medlinks.pharmacyservice.exception.ConflictException;
import com.medlinks.pharmacyservice.repository.*;
import com.medlinks.pharmacyservice.service.HorairesConfig.Horaires;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;
import java.time.*;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PharmacieDossierTest {
    private static final ZoneId TUNIS = ZoneId.of("Africa/Tunis");
    private static final LocalDateTime MIDI = LocalDateTime.of(2026, 12, 23, 12, 0);

    private final PharmacieRepository repo = mock(PharmacieRepository.class);
    private final NotificationRepository notifications = mock(NotificationRepository.class);
    private final PieceService pieces = mock(PieceService.class);
    private final ApplicationEventPublisher evenements = mock(ApplicationEventPublisher.class);
    private final Clock horloge = Clock.fixed(MIDI.atZone(TUNIS).toInstant(), TUNIS);
    private final PharmacieService service = new PharmacieService(repo, mock(StockRepository.class),
            new GardeService(horloge, new Horaires(LocalTime.of(8, 0), LocalTime.of(20, 0), true)),
            new NotificationService(notifications, horloge), pieces, evenements, horloge);
    private Pharmacie enBase;

    @BeforeEach
    void preparer() {
        when(repo.save(any(Pharmacie.class))).thenAnswer(i -> {
            enBase = i.getArgument(0);
            enBase.setId(1L);
            return enBase;
        });
        when(repo.findById(1L)).thenAnswer(i -> Optional.ofNullable(enBase));
        when(repo.findAll()).thenAnswer(i -> List.of(enBase));
        when(pieces.completes(1L)).thenReturn(true);
        service.creer(requete("1 rue A", "71 000 000", "t-100"));
    }

    private PharmacieRequest requete(String adresse, String telephone, String numeroOrdre) {
        return new PharmacieRequest("Centrale", adresse, "Tunis", telephone, 36.8, 10.2, TypePharmacie.JOUR, 7L,
                new PharmacienRequest("Trabelsi", "Sami", "sami@exemple.tn", "20 000 000", numeroOrdre), null, null, null);
    }

    private void valider() { service.valider(1L, new ValidationRequest(true, null)); }

    @Test
    void creationOuvreUnDossierEnAttente() {
        DossierResponse d = service.dossier(1L);
        assertThat(d.pharmacie().statut()).isEqualTo(StatutPharmacie.EN_ATTENTE);
        assertThat(d.pharmacie().actif()).isTrue();
        assertThat(d.pharmacien().numeroOrdre()).isEqualTo("T-100");
        assertThat(d.dateDemande()).isEqualTo(MIDI);
        assertThat(d.dateDecision()).isNull();
    }

    @Test
    void unPharmacienNAQuUneSeulePharmacie() {
        when(repo.existsByProprietaireId(7L)).thenReturn(true);
        assertThatThrownBy(() -> service.creer(requete("2 rue B", null, "T-200")))
                .isInstanceOf(ConflictException.class).hasMessage("Ce pharmacien possède déjà une pharmacie");
        // même personne sous un autre compte : le numéro d'inscription la trahit
        when(repo.existsByProprietaireId(7L)).thenReturn(false);
        when(repo.existsByNumeroOrdre("T-100")).thenReturn(true);
        assertThatThrownBy(() -> service.creer(requete("2 rue B", null, " t-100 "))).isInstanceOf(ConflictException.class);
        when(repo.existsByNumeroOrdreAndIdNot("T-300", 1L)).thenReturn(true);
        assertThatThrownBy(() -> service.modifier(1L, requete("1 rue A", null, "T-300"))).isInstanceOf(ConflictException.class);
    }

    @Test
    void validationRefuseeSansCoordonneesDuPharmacien() {
        enBase.setNumeroOrdre(null);
        assertThat(service.dossier(1L).pharmacien()).isNull();
        assertThatThrownBy(this::valider).isInstanceOf(ConflictException.class)
                .hasMessage("Dossier incomplet : les coordonnées du pharmacien manquent");
    }

    @Test
    void validationRefuseeSansLesPieces() {
        when(pieces.completes(1L)).thenReturn(false);
        assertThatThrownBy(this::valider).isInstanceOf(ConflictException.class)
                .hasMessage("Dossier incomplet : l'autorisation d'ouverture et le diplôme sont obligatoires");
        verifyNoInteractions(evenements);
    }

    @Test
    void chaqueDecisionPrevientLePharmacien() {
        service.valider(1L, new ValidationRequest(false, "Adresse incomplète"));
        valider();
        ArgumentCaptor<Notification> n = ArgumentCaptor.forClass(Notification.class);
        verify(notifications, times(2)).save(n.capture());
        verify(evenements).publishEvent((Object) new DecisionPrise("sami@exemple.tn", "Centrale", false, "Adresse incomplète"));
        verify(evenements).publishEvent((Object) new DecisionPrise("sami@exemple.tn", "Centrale", true, null));
        assertThat(n.getAllValues()).extracting(Notification::getType)
                .containsExactly(TypeNotification.REJET, TypeNotification.VALIDATION);
        assertThat(n.getAllValues().get(0).getMessage()).isEqualTo("Adresse incomplète");
        assertThat(n.getAllValues().get(0).getPharmacieId()).isEqualTo(1L);
        assertThat(n.getAllValues().get(0).isLue()).isFalse();
        assertThatThrownBy(() -> service.valider(1L, new ValidationRequest(false, " ")))
                .isInstanceOf(IllegalArgumentException.class);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void corrigerUnePharmacieRejeteeLaSoumetANouveau() {
        service.valider(1L, new ValidationRequest(false, "Adresse incomplète"));
        assertThat(service.dossier(1L).dateDecision()).isEqualTo(MIDI);
        PharmacieResponse r = service.modifier(1L, requete("1 bis rue A", "71 000 000", "T-100"));
        assertThat(r.statut()).isEqualTo(StatutPharmacie.EN_ATTENTE);
        assertThat(r.motifRejet()).isEqualTo("Adresse incomplète");
        assertThat(service.dossier(1L).dateDecision()).isNull();
        valider();
        assertThat(service.get(1L).motifRejet()).isNull();
    }

    @Test
    void seulUnChangementImportantRelanceLaVerification() {
        valider();
        assertThat(service.modifier(1L, requete("1 rue A", "71 999 999", "T-100")).statut())
                .isEqualTo(StatutPharmacie.VALIDEE);
        assertThat(service.modifier(1L, requete("9 rue Z", "71 999 999", "T-100")).statut())
                .isEqualTo(StatutPharmacie.EN_ATTENTE);
        valider();
        assertThat(service.modifier(1L, requete("9 rue Z", "71 999 999", "T-101")).statut())
                .isEqualTo(StatutPharmacie.EN_ATTENTE);
    }

    @Test
    void desactivationReversibleSansPerdreLaValidation() {
        valider();
        PharmacieResponse r = service.changerActivation(1L, new ActivationRequest(false));
        assertThat(r.actif()).isFalse();
        assertThat(r.statut()).isEqualTo(StatutPharmacie.VALIDEE);
        assertThat(service.lister(null, null, null, null, true)).isEmpty();
        assertThat(service.changerActivation(1L, new ActivationRequest(true)).actif()).isTrue();
        assertThat(service.lister(null, null, null, null, true)).hasSize(1);
    }
}
