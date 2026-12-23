package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.dto.*;
import com.medlinks.reservationservice.entity.*;
import com.medlinks.reservationservice.event.*;
import com.medlinks.reservationservice.exception.*;
import com.medlinks.reservationservice.repository.ReservationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.time.*;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ReservationServiceTest {
    private static final ZoneId TUNIS = ZoneId.of("Africa/Tunis");
    private static final LocalDateTime MIDI = LocalDateTime.of(2026, 12, 23, 12, 0);

    private final ReservationRepository repo = mock(ReservationRepository.class);
    private final PharmacieClient pharmacies = mock(PharmacieClient.class);
    private final ReservationPublisher publisher = mock(ReservationPublisher.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private Reservation enBase;
    private List<Reservation> panier = List.of();

    @BeforeEach
    void preparer() {
        when(pharmacies.pharmacie(5L)).thenReturn(new PharmacieClient.Pharmacie(5L, "VALIDEE", true));
        when(pharmacies.stock(5L, 42L)).thenReturn(new PharmacieClient.Stock(42L, 3));
        when(pharmacies.echeance(5L, Duration.ofHours(3))).thenReturn(MIDI.plusHours(3));
        when(repo.save(any())).thenAnswer(i -> enBase = i.getArgument(0));
        when(repo.saveAll(any())).thenAnswer(i -> {
            List<Reservation> lignes = i.getArgument(0);
            enBase = lignes.get(0);
            panier = lignes;
            return lignes;
        });
        when(repo.duPanier(any())).thenAnswer(i -> panier);
        when(repo.findById(1L)).thenAnswer(i -> Optional.ofNullable(enBase));
        when(repo.findByCode(any())).thenAnswer(i -> Optional.ofNullable(enBase));
    }

    private ReservationService a(LocalDateTime maintenant) {
        return new ReservationService(repo, pharmacies, publisher, notifications,
                Clock.fixed(maintenant.atZone(TUNIS).toInstant(), TUNIS), Duration.ofHours(3), Duration.ofHours(48), 5);
    }

    private ReservationResponse creer(int quantite) {
        return a(MIDI).creer(new ReservationRequest(7L, 5L, 42L, quantite));
    }

    private void reponse(String type) {
        a(MIDI).traiterReponseStock(new StockEvent(type, enBase.getCode(), 5L, 42L, enBase.getQuantite()));
    }

    @Test
    void creationEnAttentePourTroisHeures() {
        ReservationResponse r = creer(2);
        assertThat(r.statut()).isEqualTo(StatutReservation.EN_ATTENTE);
        assertThat(r.stockBloque()).isFalse();
        assertThat(r.dateExpiration()).isEqualTo(MIDI.plusHours(3));
        assertThat(r.code()).matches("R-[A-Z2-9]{8}");
        verify(publisher).publier(enBase);
    }

    @Test
    void creationRefuseeSiStockInsuffisantOuPharmacieNonValidee() {
        assertThatThrownBy(() -> creer(4)).isInstanceOf(ConflictException.class).hasMessage("Stock insuffisant pour le médicament n° 42");
        when(pharmacies.pharmacie(5L)).thenReturn(new PharmacieClient.Pharmacie(5L, "EN_ATTENTE", true));
        assertThatThrownBy(() -> creer(1)).isInstanceOf(ConflictException.class);
        when(pharmacies.pharmacie(5L)).thenReturn(new PharmacieClient.Pharmacie(5L, "VALIDEE", false));
        assertThatThrownBy(() -> creer(1)).isInstanceOf(ConflictException.class)
                .hasMessage("Cette pharmacie ne prend pas de réservations pour le moment");
        verify(repo, never()).saveAll(any());
    }

    @Test
    void confirmationSeulementApresBlocageDuStock() {
        creer(2);
        assertThatThrownBy(() -> a(MIDI).decider(1L, new DecisionRequest(true, null)))
                .isInstanceOf(ConflictException.class);
        reponse("StockReserved");
        ReservationResponse r = a(MIDI).decider(1L, new DecisionRequest(true, null));
        assertThat(r.statut()).isEqualTo(StatutReservation.CONFIRMEE);
        assertThat(r.stockBloque()).isTrue();
        verify(notifications).prevenirPharmacie(List.of(enBase), TypeNotification.NOUVELLE);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.CONFIRMEE);
    }

    @Test
    void refusExigeUnMotifEtLibereLeStock() {
        creer(2);
        reponse("StockReserved");
        assertThatThrownBy(() -> a(MIDI).decider(1L, new DecisionRequest(false, " ")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(a(MIDI).decider(1L, new DecisionRequest(false, "Ordonnance manquante")).statut())
                .isEqualTo(StatutReservation.REFUSEE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.REFUSEE);
        reponse("StockReleased");
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.LIBERE);
    }

    @Test
    void stockRefuseParLaPharmacieRefuseLaReservation() {
        creer(2);
        reponse("StockRefused");
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.REFUSEE);
        assertThat(enBase.getMotifRefus()).isEqualTo("Stock insuffisant");
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.REFUSEE);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void blocageRecuApresAnnulationEstIgnore() {
        creer(2);
        a(MIDI).annuler(1L);
        reponse("StockReserved");
        // la pharmacie n'avait pas encore vu la demande : rien à lui annoncer
        verifyNoInteractions(notifications);
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.ANNULEE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
    }

    @Test
    void expirationApresTroisHeures() {
        creer(2);
        reponse("StockReserved");
        assertThatThrownBy(() -> a(MIDI.plusHours(3)).decider(1L, new DecisionRequest(true, null)))
                .isInstanceOf(ConflictException.class).hasMessage("Cette réservation a expiré");
        when(repo.findByStatutAndDateExpirationLessThanEqual(StatutReservation.EN_ATTENTE, MIDI.plusHours(3)))
                .thenReturn(List.of(enBase));
        a(MIDI.plusHours(3)).expirer();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.EXPIREE);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.EXPIREE);
        verify(notifications).prevenirPharmacie(List.of(enBase), TypeNotification.EXPIREE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
    }

    @Test
    void annulationPrevientLaPharmacieQuiAVuLaDemande() {
        creer(2);
        reponse("StockReserved");
        a(MIDI).annuler(1L);
        verify(notifications).prevenirPharmacie(List.of(enBase), TypeNotification.ANNULEE);
        verify(notifications, never()).prevenirClient(any(), any());
    }

    private void confirmer() {
        creer(2);
        reponse("StockReserved");
        a(MIDI).decider(1L, new DecisionRequest(true, null));
        clearInvocations(publisher, notifications);
    }

    @Test
    void remiseAuClientTermineLaReservationSansRendreLeStock() {
        creer(2);
        assertThatThrownBy(() -> a(MIDI).remettre(1L)).isInstanceOf(ConflictException.class);
        confirmer();
        assertThat(enBase.getDateLimiteRetrait()).isEqualTo(MIDI.plusHours(48));
        ReservationResponse r = a(MIDI.plusHours(5)).remettre(1L);
        assertThat(r.statut()).isEqualTo(StatutReservation.RETIREE);
        assertThat(r.dateRetrait()).isEqualTo(MIDI.plusHours(5));
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.BLOQUE);
        verify(publisher).publier(enBase);
        reponse("StockCollected");
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.REMIS);
        // terminée : ni seconde remise, ni annulation
        assertThatThrownBy(() -> a(MIDI).annuler(1L)).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> a(MIDI).annulerParPharmacie(1L, new AnnulationRequest("x"))).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> a(MIDI).remettre(1L)).isInstanceOf(ConflictException.class);
    }

    @Test
    void leClientPeutAnnulerApresLaConfirmation() {
        confirmer();
        a(MIDI.plusHours(20)).annuler(1L);
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.ANNULEE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
        verify(publisher).publier(enBase);
        verify(notifications).prevenirPharmacie(List.of(enBase), TypeNotification.ANNULEE);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void laPharmaciePeutAnnulerApresLaConfirmation() {
        confirmer();
        ReservationResponse r = a(MIDI).annulerParPharmacie(1L, new AnnulationRequest("Le client a appelé"));
        assertThat(r.statut()).isEqualTo(StatutReservation.ANNULEE);
        assertThat(r.motifRefus()).isEqualTo("Le client a appelé");
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.ANNULEE);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void nonRetireeATempsRendLeStockEtPrevientLesDeux() {
        confirmer();
        LocalDateTime fin = MIDI.plusHours(48);
        when(repo.findByStatutAndDateLimiteRetraitLessThanEqual(StatutReservation.CONFIRMEE, fin)).thenReturn(List.of(enBase));
        a(fin).expirerNonRetirees();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.EXPIREE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
        verify(publisher).publier(enBase);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.NON_RETIREE);
        verify(notifications).prevenirPharmacie(List.of(enBase), TypeNotification.NON_RETIREE);
    }

    @Test
    void demandeDuSoirExpireApresLOuverture() {
        LocalDateTime demain = MIDI.plusDays(1).withHour(11);
        when(pharmacies.echeance(5L, Duration.ofHours(3))).thenReturn(demain);
        assertThat(creer(1).dateExpiration()).isEqualTo(demain);
    }

    @Test
    void pharmacieRejeteeOuSupprimeeAnnuleEtPrevientLeClient() {
        confirmer();
        when(repo.pharmacies(any())).thenReturn(List.of(5L));
        when(repo.findByPharmacieIdAndStatutIn(eq(5L), any())).thenAnswer(i -> List.of(enBase));
        // désactivée ou en cours de vérification : les boîtes promises restent à remettre
        when(pharmacies.pharmacie(5L)).thenReturn(new PharmacieClient.Pharmacie(5L, "EN_ATTENTE", false));
        a(MIDI).annulerPharmaciesRetirees();
        when(pharmacies.pharmacie(5L)).thenThrow(new ServiceIndisponibleException("arrêté"));
        a(MIDI).annulerPharmaciesRetirees();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.CONFIRMEE);
        reset(pharmacies);
        when(pharmacies.pharmacie(5L)).thenReturn(new PharmacieClient.Pharmacie(5L, "REJETEE", true));
        a(MIDI).annulerPharmaciesRetirees();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.ANNULEE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.ANNULEE);
        enBase.setStatut(StatutReservation.EN_ATTENTE);
        when(pharmacies.pharmacie(5L)).thenThrow(new NotFoundException("supprimée"));
        a(MIDI).annulerPharmaciesRetirees();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.ANNULEE);
    }

    @Test
    void ancienneConfirmationRecoitUnDelaiComplet() {
        confirmer();
        enBase.setDateLimiteRetrait(null);
        when(repo.findByStatutAndDateLimiteRetraitIsNull(StatutReservation.CONFIRMEE)).thenReturn(List.of(enBase));
        a(MIDI.plusDays(9)).expirerNonRetirees();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.CONFIRMEE);
        assertThat(enBase.getDateLimiteRetrait()).isEqualTo(MIDI.plusDays(11));
    }

    private List<ReservationResponse> creerPanier() {
        when(pharmacies.stock(5L, 43L)).thenReturn(new PharmacieClient.Stock(43L, 9));
        return a(MIDI).creerPanier(new PanierRequest(7L, 5L,
                List.of(new PanierRequest.Ligne(42L, 1), new PanierRequest.Ligne(43L, 2))));
    }

    private void repondre(int ligne, String type) {
        Reservation r = panier.get(ligne);
        when(repo.findByCode(r.getCode())).thenReturn(Optional.of(r));
        a(MIDI).traiterReponseStock(new StockEvent(type, r.getCode(), 5L, r.getMedicamentId(), r.getQuantite()));
    }

    @Test
    void panierAvecUnSeulCodeEtUneSeuleNotification() {
        List<ReservationResponse> r = creerPanier();
        assertThat(r).hasSize(2).allMatch(l -> l.panier().equals(r.get(0).code()));
        assertThat(r.get(1).code()).isNotEqualTo(r.get(0).code());
        verify(publisher, times(2)).publier(any());
        repondre(0, "StockReserved");
        verifyNoInteractions(notifications);
        assertThatThrownBy(() -> a(MIDI).deciderPanier("p", new DecisionRequest(true, null))).isInstanceOf(ConflictException.class);
        repondre(1, "StockReserved");
        verify(notifications).prevenirPharmacie(panier, TypeNotification.NOUVELLE);
        a(MIDI).deciderPanier("p", new DecisionRequest(true, null));
        assertThat(panier).hasSize(2).allMatch(l -> l.getStatut() == StatutReservation.CONFIRMEE);
        verify(notifications).prevenirClient(panier, TypeNotification.CONFIRMEE);
        a(MIDI).remettrePanier("p");
        assertThat(panier).allMatch(l -> l.getStatut() == StatutReservation.RETIREE);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void medicamentManquantNeBloquePasLeResteDuPanier() {
        creerPanier();
        List<Reservation> lignes = panier;
        repondre(0, "StockReserved");
        repondre(1, "StockRefused");
        verify(notifications).prevenirClient(List.of(lignes.get(1)), TypeNotification.REFUSEE);
        verify(notifications).prevenirPharmacie(List.of(lignes.get(0)), TypeNotification.NOUVELLE);
        a(MIDI).deciderPanier("p", new DecisionRequest(true, null));
        assertThat(lignes.get(0).getStatut()).isEqualTo(StatutReservation.CONFIRMEE);
        assertThat(lignes.get(1).getStatut()).isEqualTo(StatutReservation.REFUSEE);
    }

    @Test
    void annulationDuPanierRendTousLesStocks() {
        creerPanier();
        List<Reservation> lignes = panier;
        repondre(0, "StockReserved");
        repondre(1, "StockReserved");
        clearInvocations(publisher, notifications);
        a(MIDI).annulerPanier("p");
        assertThat(lignes).allMatch(l -> l.getStatut() == StatutReservation.ANNULEE && l.getEtatStock() == EtatStock.A_LIBERER);
        verify(publisher, times(2)).publier(any());
        verify(notifications).prevenirPharmacie(lignes, TypeNotification.ANNULEE);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void limitesDeReservation() {
        when(pharmacies.stock(5L, 42L)).thenReturn(new PharmacieClient.Stock(42L, 500));
        assertThatThrownBy(() -> creer(6)).isInstanceOf(IllegalArgumentException.class).hasMessageContaining("limitée à 5");
        PanierRequest.Ligne l = new PanierRequest.Ligne(42L, 1);
        assertThatThrownBy(() -> a(MIDI).creerPanier(new PanierRequest(7L, 5L, List.of(l, l))))
                .isInstanceOf(IllegalArgumentException.class);
        Reservation deja = new Reservation();
        deja.setMedicamentId(42L);
        when(repo.findByUserIdAndMedicamentIdInAndStatutIn(eq(7L), any(), any())).thenReturn(List.of(deja));
        assertThatThrownBy(() -> creer(1)).isInstanceOf(ConflictException.class).hasMessageContaining("déjà une réservation");
        verify(repo, never()).saveAll(any());
    }

    @Test
    void rechercheSansCritereEstRefusee() {
        assertThatThrownBy(() -> a(MIDI).rechercher(null, null, null, StatutReservation.EN_ATTENTE))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
