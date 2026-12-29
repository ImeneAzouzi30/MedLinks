import { computed, inject, Injectable } from '@angular/core';
import { forkJoin, Observable, tap } from 'rxjs';
import { AuthService } from '../auth.service';
import { Message } from '../modeles';
import { NotificationsOffres } from '../offres/notifications-offres.service';
import { charger } from '../services/chargement';
import { MedicamentService } from '../services/medicament.service';
import { messageClient, messageRetour } from '../services/messages';
import { notificationsDirectes, relireSurNotification } from '../services/notifications-directes';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

/** Notifications et alertes du client, relues toutes les 15 s tant que le site est ouvert. */
@Injectable()
export class BoiteClient {
  private readonly auth = inject(AuthService);
  private readonly reservations = inject(ReservationService);
  private readonly pharmacies = inject(PharmacieService);
  private readonly medicaments = inject(MedicamentService);
  private readonly offres = inject(NotificationsOffres);
  private readonly suivis = charger(() => (this.auth.profil() ? this.reservations.notifications() : undefined), 15_000);
  private readonly alertes = charger(() => (this.auth.profil() ? this.pharmacies.alertes() : undefined), 15_000);
  private readonly desOffres = charger(() => (this.auth.profil() ? this.offres.lister() : undefined), 10_000);

  private readonly client = computed(() => this.auth.profil()?.id);
  /** Change à chaque notification reçue en direct. */
  readonly recues = notificationsDirectes(() => {
    const userId = this.client();
    return userId === undefined ? undefined : { userId };
  });

  /** Médicaments attendus, pas encore de retour en stock. */
  readonly enAttente = computed(() => this.alertes.donnees()?.filter((a) => !a.dateDisponible) ?? []);
  /** Si un service est arrêté, les messages de l'autre restent visibles. */
  readonly messages = computed<Message[] | undefined>(() => {
    const suivis = this.suivis.donnees();
    const alertes = this.alertes.donnees();
    const desOffres = this.desOffres.donnees();
    // les deux réponses ensemble : sinon la plus lente passerait pour une nouveauté
    if (this.suivis.enCours() || this.alertes.enCours() || this.desOffres.enCours() || (!suivis && !alertes && !desOffres)) return undefined;
    return [
      ...(desOffres ?? []),
      ...(suivis ?? []).map((n) => messageClient(n, this.medicaments)),
      ...(alertes ?? []).filter((a) => a.dateDisponible).map((a) => messageRetour(a, this.medicaments)),
    ].sort((a, b) => b.date.localeCompare(a.date));
  });
  readonly erreur = computed(() => this.suivis.erreur() || this.alertes.erreur() || this.desOffres.erreur());
  readonly nonLues = computed(() => this.messages()?.filter((m) => !m.lue).length ?? 0);

  constructor() {
    relireSurNotification(this.recues, () => this.suivis.relancer());
  }

  relire(): void {
    this.suivis.relancer();
    this.alertes.relancer();
    this.desOffres.relancer();
  }

  lire(messages: Message[]): void {
    // en cas d'échec elles restent « non lues » : on peut recommencer
    const relire = () => this.relire();
    forkJoin(messages.map((m): Observable<unknown> =>
      m.origine === 'offre' ? this.offres.lire(m.id) : m.origine === 'alerte' ? this.pharmacies.lireAlerte(m.id) : this.reservations.lireNotification(m.id),
    )).subscribe({ next: relire, error: relire });
  }

  alerter(medicamentId: number): Observable<unknown> {
    return this.pharmacies.creerAlerte(medicamentId).pipe(tap(() => this.alertes.relancer()));
  }

  annulerAlerte(id: number): Observable<unknown> {
    return this.pharmacies.annulerAlerte(id).pipe(tap(() => this.alertes.relancer()));
  }
}