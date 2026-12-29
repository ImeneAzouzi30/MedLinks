import { computed, inject, Injectable } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';
import { AuthService } from '../auth.service';
import { Message } from '../modeles';
import { NotificationsOffres } from '../offres/notifications-offres.service';
import { charger } from '../services/chargement';
import { MedicamentService } from '../services/medicament.service';
import { messageDecision, messagePharmacie } from '../services/messages';
import { notificationsDirectes, relireSurNotification } from '../services/notifications-directes';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

/** La pharmacie du pharmacien connecté : il n'en a qu'une. */
@Injectable()
export class PharmacieCourante {
  private readonly service = inject(PharmacieService);
  private readonly reservations = inject(ReservationService);
  private readonly medicaments = inject(MedicamentService);
  private readonly auth = inject(AuthService);
  private readonly offres = inject(NotificationsOffres);

  readonly liste = charger(() => this.service.lister(), 15_000);
  readonly pharmacie = computed(() => {
    const compte = this.auth.profil()?.id;
    return this.liste.donnees()?.find((p) => p.proprietaireId === compte);
  });
  /** Une pharmacie déjà acceptée garde ses réservations et son stock pendant une nouvelle vérification. */
  readonly acceptee = computed(() => {
    const p = this.pharmacie();
    return p?.statut === 'VALIDEE' || (p?.statut === 'EN_ATTENTE' && p.dejaValidee);
  });
  /** Ne change qu'avec la pharmacie, pas à chaque mise à jour de la fiche. */
  readonly pharmacieId = computed(() => this.pharmacie()?.id);

  private readonly decisions = charger(() => {
    const id = this.pharmacieId();
    return id ? this.service.notifications(id) : undefined;
  }, 15_000);
  private readonly suivis = charger(() => {
    const id = this.pharmacieId();
    return id ? this.reservations.notifications(id) : undefined;
  }, 15_000);
  private readonly desOffres = charger(() => this.offres.lister(), 10_000);
  /** Change à chaque notification reçue en direct. */
  readonly recues = notificationsDirectes(() => {
    const pharmacieId = this.pharmacieId();
    return pharmacieId === undefined ? undefined : { pharmacieId };
  });
  /** Décisions et réservations, la plus récente d'abord ; si un service est arrêté, celles de l'autre restent visibles. */
  readonly messages = computed<Message[] | undefined>(() => {
    const decisions = this.decisions.donnees();
    const suivis = this.suivis.donnees();
    const desOffres = this.desOffres.donnees();
    // les deux réponses ensemble : sinon la plus lente passerait pour une nouveauté
    if (this.decisions.enCours() || this.suivis.enCours() || this.desOffres.enCours() || (!decisions && !suivis && !desOffres)) return undefined;
    return [...(desOffres ?? []), ...(decisions ?? []).map(messageDecision), ...(suivis ?? []).map((n) => messagePharmacie(n, this.medicaments))]
      .sort((a, b) => b.date.localeCompare(a.date));
  });
  readonly erreurMessages = computed(() => this.decisions.erreur() || this.suivis.erreur() || this.desOffres.erreur());
  readonly nonLues = computed(() => this.messages()?.filter((m) => !m.lue).length ?? 0);

  constructor() {
    relireSurNotification(this.recues, () => this.suivis.relancer());
  }

  relireMessages(): void {
    this.decisions.relancer();
    this.suivis.relancer();
    this.desOffres.relancer();
  }

  lire(messages: Message[]): void {
    const id = this.pharmacieId()!;
    // en cas d'échec elles restent « non lues » : le pharmacien peut recommencer
    const relire = () => this.relireMessages();
    forkJoin(messages.map((m): Observable<unknown> =>
      m.origine === 'offre' ? this.offres.lire(m.id) : m.origine === 'decision' ? this.service.lireNotification(id, m.id) : this.reservations.lireNotification(m.id),
    )).subscribe({ next: relire, error: relire });
  }
}