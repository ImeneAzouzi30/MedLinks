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
    private final CompteClient comptes = mock(CompteClient.class);
    private final OrdonnanceClient ordonnances = mock(OrdonnanceClient.class);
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
        return new ReservationService(repo, pharmacies, comptes, ordonnances, publisher, notifications,
                Clock.fixed(maintenant.atZone(TUNIS).toInstant(), TUNIS), Duration.ofHours(3), Duration.ofHours(3), 5);
    }

    private ReservationResponse creer(int quantite) {
        return a(MIDI).creer(7L, new ReservationRequest(5L, 42L, quantite, null));
    }

    private void reponse(String type) {
        a(MIDI).traiterReponseStock(new StockEvent(type, enBase.getCode(), 5L, 42L, enBase.getQuantite()));
    }

    @Test
    void creationPrevientLaPharmacieSansBloquerLeStock() {
        ReservationResponse r = creer(2);
        assertThat(r.statut()).isEqualTo(StatutReservation.EN_ATTENTE);
        assertThat(r.stockBloque()).isFalse();
        assertThat(r.dateExpiration()).isEqualTo(MIDI.plusHours(3));
        assertThat(r.code()).matches("R-[A-Z2-9]{8}");
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.AUCUN);
        verifyNoInteractions(publisher);
        verify(notifications).prevenirPharmacie(List.of(enBase), TypeNotification.NOUVELLE);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void leNomDuClientEstGardeMaisPasObligatoire() {
        assertThat(creer(1).nomClient()).isNull();
        when(comptes.nom(7L)).thenReturn("Imene Azouzi");
        assertThat(creer(1).nomClient()).isEqualTo("Imene Azouzi");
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
    void laConfirmationBloqueLeStockPuisPrevientLeClient() {
        creer(2);
        ReservationResponse r = accepter();
        assertThat(r.statut()).isEqualTo(StatutReservation.EN_ATTENTE);
        assertThat(r.confirmationEnCours()).isTrue();
        verify(publisher).publier(enBase);
        verify(notifications, never()).prevenirClient(any(), any());
        assertThatThrownBy(this::accepter).isInstanceOf(ConflictException.class).hasMessageContaining("déjà en cours");
        reponse("StockReserved");
        r = a(MIDI).get(1L);
        assertThat(r.statut()).isEqualTo(StatutReservation.CONFIRMEE);
        assertThat(r.stockBloque()).isTrue();
        assertThat(r.confirmationEnCours()).isFalse();
        assertThat(r.dateLimiteRetrait()).isEqualTo(MIDI.plusHours(3));
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.CONFIRMEE);
    }

    private ReservationResponse accepter() { return a(MIDI).decider(1L, new DecisionRequest(true, null)); }

    @Test
    void confirmationImpossibleSiLeStockEstPartiEntreTemps() {
        creer(2);
        when(pharmacies.stock(5L, 42L)).thenReturn(new PharmacieClient.Stock(42L, 1));
        assertThatThrownBy(this::accepter).isInstanceOf(ConflictException.class).hasMessageContaining("Stock insuffisant");
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.EN_ATTENTE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.AUCUN);
        verifyNoInteractions(publisher);
    }

    @Test
    void ancienneDemandeDejaBloqueeEstConfirmeeToutDeSuite() {
        creer(2);
        enBase.setEtatStock(EtatStock.BLOQUE);
        assertThat(accepter().statut()).isEqualTo(StatutReservation.CONFIRMEE);
        verifyNoInteractions(publisher);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.CONFIRMEE);
    }

    @Test
    void refusExigeUnMotifEtNeTouchePasAuStock() {
        creer(2);
        assertThatThrownBy(() -> a(MIDI).decider(1L, new DecisionRequest(false, " ")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(a(MIDI).decider(1L, new DecisionRequest(false, "Ordonnance manquante")).statut())
                .isEqualTo(StatutReservation.REFUSEE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.AUCUN);
        verifyNoInteractions(publisher);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.REFUSEE);
    }

    @Test
    void stockRefuseParLaPharmacieRefuseLaReservation() {
        creer(2);
        accepter();
        clearInvocations(notifications);
        reponse("StockRefused");
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.REFUSEE);
        assertThat(enBase.getMotifRefus()).isEqualTo("Stock insuffisant");
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.REFUSEE);
        verifyNoMoreInteractions(notifications);
    }

    @Test
    void blocageRecuApresAnnulationEstIgnore() {
        creer(2);
        accepter();
        a(MIDI).annuler(1L);
        reponse("StockReserved");
        verify(notifications, never()).prevenirClient(any(), any());
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.ANNULEE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
        reponse("StockReleased");
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.LIBERE);
    }

    @Test
    void sansReponseLaDemandeResteConfirmable() {
        creer(2);
        a(MIDI.plusDays(1)).expirerNonRetirees();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.EN_ATTENTE);
        a(MIDI.plusDays(1)).decider(1L, new DecisionRequest(true, null));
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.DEMANDE);
    }

    @Test
    void annulationAvantLaReponsePrevientLaPharmacie() {
        creer(2);
        a(MIDI).annuler(1L);
        verifyNoInteractions(publisher);
        verify(notifications).prevenirPharmacie(List.of(enBase), TypeNotification.ANNULEE);
        verify(notifications, never()).prevenirClient(any(), any());
    }

    private void confirmer() {
        creer(2);
        accepter();
        reponse("StockReserved");
        clearInvocations(publisher, notifications);
    }

    @Test
    void remiseAuClientTermineLaReservationSansRendreLeStock() {
        creer(2);
        assertThatThrownBy(() -> a(MIDI).remettre(1L)).isInstanceOf(ConflictException.class);
        confirmer();
        assertThat(enBase.getDateLimiteRetrait()).isEqualTo(MIDI.plusHours(3));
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
        LocalDateTime fin = MIDI.plusHours(3);
        when(repo.findByStatutAndDateLimiteRetraitLessThanEqual(StatutReservation.CONFIRMEE, fin)).thenReturn(List.of(enBase));
        a(fin).expirerNonRetirees();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.EXPIREE);
        assertThat(enBase.getEtatStock()).isEqualTo(EtatStock.A_LIBERER);
        verify(publisher).publier(enBase);
        verify(notifications).prevenirClient(List.of(enBase), TypeNotification.NON_RETIREE);
        verify(notifications).prevenirPharmacie(List.of(enBase), TypeNotification.NON_RETIREE);
    }

    @Test
    void delaisComptesEnHeuresDOuverture() {
        LocalDateTime demain = MIDI.plusDays(1).withHour(11);
        when(pharmacies.echeance(5L, Duration.ofHours(3))).thenReturn(demain);
        assertThat(creer(1).dateExpiration()).isEqualTo(demain);
        accepter();
        assertThat(enBase.getDateLimiteRetrait()).isEqualTo(demain);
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
        assertThat(enBase.getDateLimiteRetrait()).isEqualTo(MIDI.plusDays(9).plusHours(3));
    }

    private List<ReservationResponse> creerPanier() {
        when(pharmacies.stock(5L, 43L)).thenReturn(new PharmacieClient.Stock(43L, 9));
        return a(MIDI).creerPanier(7L, new PanierRequest(5L,
                List.of(new PanierRequest.Ligne(42L, 1, null), new PanierRequest.Ligne(43L, 2, null))));
    }

    private void repondre(int ligne, String type) { repondre(panier.get(ligne), type); }

    @Test
    void laConfirmationAnnonceLOrdonnanceJointe() {
        creer(2);
        enBase.setOrdonnanceId("ord-1");
        a(MIDI).decider(1L, new DecisionRequest(true, null));
        verify(publisher, never()).ordonnanceAcceptee(any());
        reponse("StockReserved");
        verify(publisher).ordonnanceAcceptee(enBase);
    }

    @Test
    void unRefusOuUneReservationSansOrdonnanceNAnnonceRien() {
        creer(2);
        a(MIDI).decider(1L, new DecisionRequest(true, null));
        reponse("StockReserved");
        creer(2);
        enBase.setOrdonnanceId("ord-1");
        a(MIDI).decider(1L, new DecisionRequest(false, "Ordonnance illisible"));
        verify(publisher, never()).ordonnanceAcceptee(any());
    }

    private void repondre(Reservation r, String type) {
        when(repo.findByCode(r.getCode())).thenReturn(Optional.of(r));
        a(MIDI).traiterReponseStock(new StockEvent(type, r.getCode(), 5L, r.getMedicamentId(), r.getQuantite()));
    }

    @Test
    void panierAvecUnSeulCodeEtUneSeuleNotification() {
        List<ReservationResponse> r = creerPanier();
        assertThat(r).hasSize(2).allMatch(l -> l.panier().equals(r.get(0).code()));
        assertThat(r.get(1).code()).isNotEqualTo(r.get(0).code());
        verify(notifications).prevenirPharmacie(panier, TypeNotification.NOUVELLE);
        a(MIDI).deciderPanier("p", new DecisionRequest(true, null));
        verify(publisher, times(2)).publier(any());
        repondre(0, "StockReserved");
        verify(notifications, never()).prevenirClient(any(), any());
        repondre(1, "StockReserved");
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
        when(repo.duPanier(any())).thenReturn(lignes);
        a(MIDI).deciderPanier("p", new DecisionRequest(true, null));
        repondre(lignes.get(0), "StockReserved");
        repondre(lignes.get(1), "StockRefused");
        verify(notifications).prevenirClient(List.of(lignes.get(1)), TypeNotification.REFUSEE);
        verify(notifications).prevenirClient(List.of(lignes.get(0)), TypeNotification.CONFIRMEE);
        assertThat(lignes.get(0).getStatut()).isEqualTo(StatutReservation.CONFIRMEE);
        assertThat(lignes.get(1).getStatut()).isEqualTo(StatutReservation.REFUSEE);
    }

    @Test
    void annulationDuPanierRendTousLesStocks() {
        creerPanier();
        List<Reservation> lignes = panier;
        a(MIDI).deciderPanier("p", new DecisionRequest(true, null));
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
        PanierRequest.Ligne l = new PanierRequest.Ligne(42L, 1, null);
        assertThatThrownBy(() -> a(MIDI).creerPanier(7L, new PanierRequest(5L, List.of(l, l))))
                .isInstanceOf(IllegalArgumentException.class);
        demande(5L);
        assertThatThrownBy(() -> creer(1)).isInstanceOf(ConflictException.class).hasMessageContaining("dans cette pharmacie");
        verify(repo, never()).saveAll(any());
    }

    /** Demande déjà faite par le même client, pour le même médicament. */
    private Reservation demande(Long pharmacieId) {
        Reservation r = new Reservation();
        r.setCode("R-" + pharmacieId);
        r.setUserId(7L);
        r.setPharmacieId(pharmacieId);
        r.setMedicamentId(42L);
        r.setQuantite(1);
        when(repo.findByUserIdAndMedicamentIdInAndStatutIn(eq(7L), any(), any())).thenReturn(List.of(r));
        return r;
    }

    @Test
    void uneAcceptationLaisseLesAutresDemandesEnAttente() {
        Reservation autre = demande(6L);
        creer(1);
        accepter();
        reponse("StockReserved");
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.CONFIRMEE);
        // c'est le client qui choisit d'annuler les autres
        assertThat(autre.getStatut()).isEqualTo(StatutReservation.EN_ATTENTE);
        verify(notifications, never()).prevenirPharmacie(any(), eq(TypeNotification.ANNULEE));
    }

    @Test
    void pasDeNouvelleDemandeQuandUnePharmacieADejaAccepte() {
        demande(6L).setStatut(StatutReservation.CONFIRMEE);
        assertThatThrownBy(() -> creer(1)).isInstanceOf(ConflictException.class).hasMessageContaining("déjà accepté");
    }

    @Test
    void unMedicamentSurOrdonnanceDemandeUneOrdonnance() {
        when(ordonnances.requise(42L)).thenReturn(true);
        assertThatThrownBy(() -> creer(1)).isInstanceOf(ConflictException.class)
                .hasMessage("Joignez votre ordonnance pour le médicament n° 42");
        doThrow(new NotFoundException("Ordonnance introuvable")).when(ordonnances).verifier("autre", 7L);
        assertThatThrownBy(() -> a(MIDI).creer(7L, new ReservationRequest(5L, 42L, 1, "autre"))).isInstanceOf(NotFoundException.class);
        verify(repo, never()).saveAll(any());
        assertThat(a(MIDI).creer(7L, new ReservationRequest(5L, 42L, 1, "o1")).ordonnanceId()).isEqualTo("o1");
    }

    @Test
    void chaqueMedicamentDuPanierGardeSonOrdonnance() {
        when(pharmacies.stock(5L, 43L)).thenReturn(new PharmacieClient.Stock(43L, 9));
        when(pharmacies.stock(5L, 44L)).thenReturn(new PharmacieClient.Stock(44L, 9));
        when(pharmacies.stock(5L, 45L)).thenReturn(new PharmacieClient.Stock(45L, 9));
        for (long id : List.of(43L, 44L, 45L)) when(ordonnances.requise(id)).thenReturn(true);
        List<ReservationResponse> r = a(MIDI).creerPanier(7L, new PanierRequest(5L, List.of(
                new PanierRequest.Ligne(42L, 1, null), new PanierRequest.Ligne(43L, 2, "o1"),
                new PanierRequest.Ligne(44L, 1, "o1"), new PanierRequest.Ligne(45L, 1, "o2"))));
        assertThat(r).extracting(ReservationResponse::ordonnanceId).containsExactly(null, "o1", "o1", "o2");
        // la même ordonnance n'est vérifiée qu'une fois
        verify(ordonnances, times(1)).verifier("o1", 7L);
        verify(ordonnances, times(1)).verifier("o2", 7L);
    }

    @Test
    void uneOrdonnanceManquanteBloqueToutLePanier() {
        when(pharmacies.stock(5L, 43L)).thenReturn(new PharmacieClient.Stock(43L, 9));
        when(ordonnances.requise(anyLong())).thenReturn(true);
        assertThatThrownBy(() -> a(MIDI).creerPanier(7L, new PanierRequest(5L, List.of(
                new PanierRequest.Ligne(42L, 1, "o1"), new PanierRequest.Ligne(43L, 2, null)))))
                .isInstanceOf(ConflictException.class).hasMessageContaining("n° 43");
        verify(repo, never()).saveAll(any());
    }

    @Test
    void sansOrdonnanceDemandeeLeServiceDesOrdonnancesNEstPasAppele() {
        assertThat(creer(1).ordonnanceId()).isNull();
        verify(ordonnances, never()).verifier(any(), any());
    }

    @Test
    void leClientSupprimeSeulementUneReservationTerminee() {
        creer(1);
        when(repo.findAllById(List.of(1L))).thenAnswer(i -> List.of(enBase));
        assertThatThrownBy(() -> a(MIDI).masquer(List.of(1L))).isInstanceOf(ConflictException.class);
        assertThat(enBase.isMasquee()).isFalse();
        a(MIDI).annuler(1L);
        a(MIDI).masquer(List.of(1L));
        assertThat(a(MIDI).get(1L).masquee()).isTrue();
        assertThat(enBase.getStatut()).isEqualTo(StatutReservation.ANNULEE);
        assertThatThrownBy(() -> a(MIDI).masquer(List.of(99L))).isInstanceOf(NotFoundException.class);
    }

    @Test
    void rechercheSansCritereEstRefusee() {
        assertThatThrownBy(() -> a(MIDI).rechercher(null, null, null, StatutReservation.EN_ATTENTE))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
