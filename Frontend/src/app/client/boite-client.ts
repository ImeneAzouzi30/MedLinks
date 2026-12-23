import { computed, inject, Injectable } from '@angular/core';
import { forkJoin, Observable, tap } from 'rxjs';
import { Message } from '../modeles';
import { charger } from '../services/chargement';
import { MedicamentService } from '../services/medicament.service';
import { messageClient, messageRetour } from '../services/messages';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

/** Notifications et alertes du client, relues toutes les 15 s tant que le site est ouvert. */
@Injectable()
export class BoiteClient {
  private readonly reservations = inject(ReservationService);
  private readonly pharmacies = inject(PharmacieService);
  private readonly medicaments = inject(MedicamentService);
  private readonly suivis = charger(() => this.reservations.notifications(), 15_000);
  private readonly alertes = charger(() => this.pharmacies.alertes(), 15_000);

  /** Médicaments attendus, pas encore de retour en stock. */
  readonly enAttente = computed(() => this.alertes.donnees()?.filter((a) => !a.dateDisponible) ?? []);
  /** Si un service est arrêté, les messages de l'autre restent visibles. */
  readonly messages = computed<Message[] | undefined>(() => {
    const suivis = this.suivis.donnees();
    const alertes = this.alertes.donnees();
    if (!suivis && !alertes) return undefined;
    return [
      ...(suivis ?? []).map((n) => messageClient(n, this.medicaments)),
      ...(alertes ?? []).filter((a) => a.dateDisponible).map((a) => messageRetour(a, this.medicaments)),
    ].sort((a, b) => b.date.localeCompare(a.date));
  });
  readonly erreur = computed(() => this.suivis.erreur() || this.alertes.erreur());
  readonly nonLues = computed(() => this.messages()?.filter((m) => !m.lue).length ?? 0);

  relire(): void {
    this.suivis.relancer();
    this.alertes.relancer();
  }

  lire(messages: Message[]): void {
    // en cas d'échec elles restent « non lues » : on peut recommencer
    const relire = () => this.relire();
    forkJoin(messages.map((m): Observable<unknown> =>
      m.origine === 'alerte' ? this.pharmacies.lireAlerte(m.id) : this.reservations.lireNotification(m.id),
    )).subscribe({ next: relire, error: relire });
  }

  alerter(medicamentId: number): Observable<unknown> {
    return this.pharmacies.creerAlerte(medicamentId).pipe(tap(() => this.alertes.relancer()));
  }

  annulerAlerte(id: number): Observable<unknown> {
    return this.pharmacies.annulerAlerte(id).pipe(tap(() => this.alertes.relancer()));
  }
}
