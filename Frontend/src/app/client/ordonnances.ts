import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { Reservation } from '../modeles';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { Bandeau } from '../partage/bandeau';
import { Fenetre } from '../partage/fenetre';
import { VoirOrdonnance } from '../partage/voir-ordonnance';
import { charger, messageErreur } from '../services/chargement';
import { MedicamentService } from '../services/medicament.service';
import { Ordonnance, OrdonnanceService } from '../services/ordonnance.service';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

/** Ordonnances déposées par le client, avec les réservations auxquelles elles sont jointes. */
@Component({
  selector: 'app-ordonnances',
  imports: [Attente, Avis, Badge, Bandeau, Fenetre, RouterLink, VoirOrdonnance],
  template: `
    <app-bandeau titre="Mes ordonnances" sousTitre="La même ordonnance peut servir à plusieurs médicaments" />
    <div class="cadre page">
      @if (ordonnances.donnees(); as page) {
        <ul class="sans-puces">
          @for (o of page.content; track o.id) {
            @let liees = reservationsDe(o.id);
            <li class="bloc">
              <div class="rangee entre">
                <div>
                  <h2>Dr {{ o.doctorName }}</h2>
                  <span class="gris">Écrite le {{ jour(o.issueDate) }}, déposée le {{ jour(o.createdAt) }}</span>
                </div>
                <div class="rangee">
                  <app-voir-ordonnance [id]="o.id" />
                  @if (reservations.donnees() && !liees.length) {<button class="btn danger-clair" type="button" (click)="demander(o)">Supprimer</button>}
                </div>
              </div>
              @if (liees.length) {
                <h3>Réservations avec cette ordonnance</h3>
                <ul class="sans-puces">
                  @for (r of liees; track r.id) {
                    <li class="ligne">
                      <div><strong>{{ medicaments.libelle(r.medicamentId) }}</strong><span class="gris">{{ medicaments.quantite(r.medicamentId, r.quantite) }}, {{ pharmacies().get(r.pharmacieId) }}</span></div>
                      <app-badge [nom]="r.statut" />
                      @if (r.motifRefus) {<p>Motif : {{ r.motifRefus }}</p>}
                    </li>
                  }
                </ul>
                <p class="gris">Attachée à une réservation, elle ne peut pas être supprimée.</p>
              } @else if (reservations.donnees()) {
                <p class="gris">Pas encore jointe à une réservation.</p>
              } @else if (reservations.erreur()) {
                <p class="gris">Réservations liées indisponibles pour le moment.</p>
              }
            </li>
          } @empty {
            <li>
              <h2>Aucune ordonnance déposée</h2>
              <p class="gris">Vous la joignez au moment de réserver un médicament sur ordonnance.</p>
              <a class="btn" routerLink="/medicaments">Trouver un médicament</a>
            </li>
          }
        </ul>
        @if (page.totalPages > 1) {<p class="gris">Vos {{ page.content.length }} ordonnances les plus récentes sont affichées.</p>}
      } @else if (ordonnances.erreur()) {
        <app-avis titre="Ordonnances indisponibles" [texte]="ordonnances.erreur()">
          <button class="btn danger" type="button" (click)="ordonnances.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Chargement de vos ordonnances" />
      }
    </div>
    @if (aSupprimer(); as o) {
      <app-fenetre titre="Supprimer cette ordonnance ?" (ferme)="aSupprimer.set(undefined)">
        <p>Dr {{ o.doctorName }}, {{ jour(o.issueDate) }}. Le fichier est effacé définitivement.</p>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="aSupprimer.set(undefined)">Garder</button>
          <button class="btn danger" type="button" [disabled]="envoi()" (click)="supprimer(o)">Supprimer</button>
        </div>
      </app-fenetre>
    }
  `,
  styles: `
    .bloc { margin-bottom: 20px; }
    h2 { margin: 0; font-size: 22px; overflow-wrap: anywhere; }
    h3 { margin: 18px 0 8px; font-size: 17px; }
    .ligne { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; margin-bottom: 8px; padding: 12px 18px; border-radius: 22px; background: var(--pate); box-shadow: var(--relief-petit); }
    .ligne > div { flex: 1 1 200px; min-width: 0; }
    .ligne strong, .ligne div span { display: block; }
    .ligne p { flex: 1 1 100%; margin: 0; overflow-wrap: anywhere; }
    .bloc > p { margin: 12px 0 0; }
  `,
})
export class Ordonnances {
  private readonly auth = inject(AuthService);
  private readonly service = inject(OrdonnanceService);
  private readonly serviceReservations = inject(ReservationService);
  private readonly servicePharmacies = inject(PharmacieService);
  protected readonly medicaments = inject(MedicamentService);

  protected readonly ordonnances = charger(() => (this.auth.profil() ? this.service.mesOrdonnances(0, 50) : undefined));
  protected readonly reservations = charger(() => (this.auth.profil() ? this.serviceReservations.duClient() : undefined), 10_000);
  private readonly lieux = charger(() => this.servicePharmacies.lister());
  protected readonly pharmacies = computed(() => new Map(this.lieux.donnees()?.map((p) => [p.id, p.nom])));

  protected readonly aSupprimer = signal<Ordonnance | undefined>(undefined);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected reservationsDe(id: string): Reservation[] {
    return this.reservations.donnees()?.filter((r) => r.ordonnanceId === id) ?? [];
  }

  /** Date seule, ou date et heure. */
  protected jour(date: string): string {
    return new Date(date.slice(0, 10) + 'T00:00').toLocaleDateString('fr-FR');
  }

  protected demander(o: Ordonnance): void {
    this.erreur.set('');
    this.aSupprimer.set(o);
  }

  protected supprimer(o: Ordonnance): void {
    this.envoi.set(true);
    this.service.supprimer(o.id).subscribe({
      next: () => {
        this.envoi.set(false);
        this.aSupprimer.set(undefined);
        this.ordonnances.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
