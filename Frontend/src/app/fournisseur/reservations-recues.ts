import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OffreService, ReservationRecue } from '../offres/offre.service';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { Bandeau } from '../partage/bandeau';
import { charger } from '../services/chargement';
import { FournisseurCourant } from './fournisseur-courant';

/** Qui a réservé les offres du fournisseur connecté : des patients (solidaire) ou des pharmaciens (laboratoire). */
@Component({
  selector: 'app-reservations-recues',
  imports: [Attente, Avis, Badge, Bandeau, DatePipe, DecimalPipe, RouterLink],
  template: `
    <app-bandeau titre="Réservations reçues" [sousTitre]="resume()" />
    <div class="cadre page pile">
      @if (liste.donnees(); as reservations) {
        @if (reservations.length) {
          <ul class="sans-puces">
            @for (r of reservations; track r.id) {
              <li class="ligne">
                <div class="qui"><span class="gris">{{ client() }}</span><strong>{{ r.nomClient || 'Nom non enregistré' }}</strong></div>
                <div class="quoi"><strong>{{ r.medicamentNom }}</strong><div>Quantité : {{ r.quantite }}</div></div>
                <div class="quand">
                  <strong>{{ r.prixUnitaire ? (r.prixUnitaire * r.quantite | number: '1.3-3') + ' DT' : 'Don' }}</strong>
                  <div class="gris">Le {{ r.dateCreation | date: 'dd/MM/yyyy HH:mm' }}</div>
                </div>
                <app-badge [nom]="r.refusee ? 'REFUSEE' : r.annulee ? 'ANNULEE' : 'RESERVEE'" />
              </li>
            }
          </ul>
        } @else {
          <section>
            <h2 class="titre-section">Aucune réservation</h2>
            <p class="gris">Les réservations de vos offres apparaîtront ici.</p>
            <a class="btn" routerLink="/fournisseur">Voir mes offres</a>
          </section>
        }
      } @else if (liste.erreur()) {
        <app-avis titre="Réservations indisponibles" [texte]="liste.erreur()">
          <button class="btn danger" type="button" (click)="liste.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Chargement des réservations" />
      }
    </div>
  `,
  styles: `
    .ligne { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 24px; padding: 16px 24px; margin-bottom: 14px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); }
    .qui, .quoi { flex: 2 1 200px; overflow-wrap: anywhere; }
    .quand { flex: 1 1 170px; }
    .qui span, .qui strong { display: block; }
    .qui strong, .quoi strong { font-size: 18px; color: var(--nuit); }
  `,
})
export class ReservationsRecues {
  private readonly service = inject(OffreService);
  private readonly fiche = inject(FournisseurCourant).fiche;

  protected readonly liste = charger(() => this.service.reservationsRecues(), 10_000);
  protected readonly client = computed(() => (this.fiche.donnees()?.type === 'LABORATOIRE' ? 'Pharmacien' : 'Patient'));
  protected readonly resume = computed(() => {
    const enCours = (this.liste.donnees() ?? []).filter((r: ReservationRecue) => !r.annulee && !r.refusee).length;
    const qui = this.client() === 'Pharmacien' ? 'Les pharmaciens' : 'Les patients';
    return `${qui} qui ont réservé vos offres : ${enCours} réservation${enCours > 1 ? 's' : ''} en cours`;
  });
}
