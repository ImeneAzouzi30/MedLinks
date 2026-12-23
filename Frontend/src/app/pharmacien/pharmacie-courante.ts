import { computed, inject, Injectable, signal } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';
import { Message } from '../modeles';
import { charger } from '../services/chargement';
import { MedicamentService } from '../services/medicament.service';
import { messageDecision, messagePharmacie } from '../services/messages';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

const CLE = 'medlinks.pharmacie';
/** Compte sans pharmacie : c'est lui qui peut en créer une. */
export const NOUVEAU = -1;

/**
 * La pharmacie du pharmacien : il n'en a qu'une.
 * Tant que la connexion n'existe pas, le pharmacien se choisit dans le menu ;
 * ensuite ce sera la pharmacie dont proprietaireId est le pharmacien connecté.
 */
@Injectable()
export class PharmacieCourante {
  private readonly service = inject(PharmacieService);
  private readonly reservations = inject(ReservationService);
  private readonly medicaments = inject(MedicamentService);
  private readonly id = signal(Number(localStorage.getItem(CLE)) || 0);

  readonly liste = charger(() => this.service.lister(), 15_000);
  readonly pharmacie = computed(() => {
    if (this.id() === NOUVEAU) return undefined;
    const liste = this.liste.donnees();
    return liste?.find((p) => p.id === this.id()) ?? liste?.[0];
  });
  /** Ne change qu'avec la pharmacie choisie, pas à chaque mise à jour de la fiche. */
  readonly pharmacieId = computed(() => this.pharmacie()?.id);

  private readonly decisions = charger(() => {
    const id = this.pharmacieId();
    return id ? this.service.notifications(id) : undefined;
  }, 15_000);
  private readonly suivis = charger(() => {
    const id = this.pharmacieId();
    return id ? this.reservations.notifications(id) : undefined;
  }, 15_000);
  /** Décisions et réservations, la plus récente d'abord ; si un service est arrêté, celles de l'autre restent visibles. */
  readonly messages = computed<Message[] | undefined>(() => {
    const decisions = this.decisions.donnees();
    const suivis = this.suivis.donnees();
    if (!decisions && !suivis) return undefined;
    return [...(decisions ?? []).map(messageDecision), ...(suivis ?? []).map((n) => messagePharmacie(n, this.medicaments))]
      .sort((a, b) => b.date.localeCompare(a.date));
  });
  readonly erreurMessages = computed(() => this.decisions.erreur() || this.suivis.erreur());
  readonly nonLues = computed(() => this.messages()?.filter((m) => !m.lue).length ?? 0);

  relireMessages(): void {
    this.decisions.relancer();
    this.suivis.relancer();
  }

  lire(messages: Message[]): void {
    const id = this.pharmacieId()!;
    // en cas d'échec elles restent « non lues » : le pharmacien peut recommencer
    const relire = () => this.relireMessages();
    forkJoin(messages.map((m): Observable<unknown> =>
      m.origine === 'decision' ? this.service.lireNotification(id, m.id) : this.reservations.lireNotification(m.id),
    )).subscribe({ next: relire, error: relire });
  }

  choisir(id: number): void {
    localStorage.setItem(CLE, String(id));
    this.id.set(id);
  }
}
