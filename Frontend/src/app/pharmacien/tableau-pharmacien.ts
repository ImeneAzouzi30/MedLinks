import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OffresAccueil } from '../client/offres-accueil';
import { Reservation } from '../modeles';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { Bilan } from '../partage/bilan';
import { EntetePage } from '../partage/entete-page';
import { Jauge } from '../partage/jauge';
import { charger } from '../services/chargement';
import { etatStock, niveauStock } from '../services/formats';
import { regrouper } from '../services/groupes';
import { MedicamentService } from '../services/medicament.service';
import { relireSurNotification } from '../services/notifications-directes';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';
import { InterrupteurGarde } from './interrupteur-garde';
import { PharmacieCourante } from './pharmacie-courante';
import { SansPharmacie } from './sans-pharmacie';
import { TableReservations } from './table-reservations';

@Component({
  selector: 'app-tableau-pharmacien',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Attente, Avis, Badge, Bilan, EntetePage, InterrupteurGarde, Jauge, OffresAccueil, RouterLink, SansPharmacie, TableReservations],
  template: `
    @if (courante.pharmacie(); as p) {
      <app-entete-page [titre]="titre()" sousTitre="Les boîtes sont mises de côté quand vous confirmez" />
      <div class="pile">
        @if (enAttente(); as liste) {
          <app-table-reservations [reservations]="liste" [toutes]="reservations.donnees()" vide="Aucune réservation en attente." (change)="reservations.relancer()" />
        } @else if (reservations.erreur()) {
          <app-avis titre="Réservations indisponibles" [texte]="reservations.erreur()">
            <button class="btn danger" type="button" (click)="reservations.relancer()">Réessayer</button>
          </app-avis>
        } @else {
          <app-attente titre="Chargement des réservations" />
        }
        @if (aRemettre(); as liste) {
          @if (liste.length) {
            <section>
              <h2>À remettre aux clients</h2>
              <p class="gris">Gardez ces boîtes jusqu’à la date limite, puis cliquez sur « Remis au client » quand le client passe. S’il ne vient pas, elles reviennent en stock automatiquement.</p>
              <app-table-reservations [reservations]="liste" [toutes]="reservations.donnees()" (change)="reservations.relancer()" />
            </section>
          }
        }
        @if (bilan(); as b) {
          <section>
            <h2>Ce mois-ci</h2>
            <app-bilan [chiffres]="b" />
          </section>
        }
        <div class="colonnes">
          <section class="reappro">
            <div class="rangee entre"><h2>À réapprovisionner</h2><a class="lien" routerLink="/pharmacien/stock">Tout le stock</a></div>
            @if (aCommander(); as liste) {
              <div class="defile">
                <table class="tableau court">
                  <thead><tr><th scope="col">Médicament</th><th scope="col">Reste</th><th scope="col">État</th></tr></thead>
                  <tbody>
                    @for (s of liste; track s.id) {
                      <tr>
                        <th scope="row">{{ medicaments.libelle(s.medicamentId) }}@if (attendus().get(s.medicamentId); as n) {<span>{{ clients(n) }}</span>}</th>
                        <td data-titre="Reste"><span class="nombre">{{ s.quantite }}</span><app-jauge [valeur]="niveau(s)" [ton]="s.quantite ? 'attention' : 'alerte'" [libelle]="'Niveau du stock : ' + niveau(s) + ' %'" /></td>
                        <td data-titre="État"><app-badge [nom]="etat(s)" /></td>
                      </tr>
                    } @empty {
                      <tr><td colspan="3" class="vide">Rien à commander.</td></tr>
                    }
                  </tbody>
                </table>
              </div>
              @if (absents(); as texte) {<p class="gris">Demandés aussi, mais absents de votre stock : {{ texte }}.</p>}
            } @else if (stocks.erreur()) {
              <app-avis titre="Stock indisponible" [texte]="stocks.erreur()">
                <button class="btn danger" type="button" (click)="stocks.relancer()">Réessayer</button>
              </app-avis>
            }
          </section>
          @if (p.typePharmacie === 'JOUR') {<app-interrupteur-garde [pharmacie]="p" />}
        </div>
        <app-offres-accueil />
      </div>
    } @else {
      <app-sans-pharmacie />
    }
  `,
  styles: `
    .reappro { flex: 3 1 420px; }
    app-interrupteur-garde { flex: 2 1 300px; }
    h2 { margin: 0; font-size: 26px; }
    section > p { margin: 6px 0 12px; }
  `,
})
export class TableauPharmacien {
  private readonly pharmacies = inject(PharmacieService);
  private readonly service = inject(ReservationService);
  protected readonly courante = inject(PharmacieCourante);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly niveau = niveauStock;
  protected readonly etat = etatStock;

  protected readonly reservations = charger(() => {
    const id = this.courante.pharmacieId();
    return id ? this.service.dePharmacie(id) : undefined;
  }, 10_000);
  protected readonly stocks = charger(() => {
    const id = this.courante.pharmacieId();
    return id ? this.pharmacies.stocks(id) : undefined;
  }, 30_000);

  constructor() {
    relireSurNotification(this.courante.recues, () => this.reservations.relancer());
  }

  protected readonly enAttente = computed(() => this.reservations.donnees()?.filter((r) => r.statut === 'EN_ATTENTE'));
  /** Confirmées, pas encore retirées ; la date limite la plus proche d'abord. */
  protected readonly aRemettre = computed(() =>
    this.reservations.donnees()
      ?.filter((r) => r.statut === 'CONFIRMEE')
      .sort((a, b) => (a.dateLimiteRetrait ?? '').localeCompare(b.dateLimiteRetrait ?? '')),
  );
  /** Réservations créées depuis le début du mois ; un panier compte pour une. */
  protected readonly bilan = computed(() => {
    const liste = this.reservations.donnees();
    if (!liste) return undefined;
    const jour = new Date();
    const debut = new Date(jour.getFullYear(), jour.getMonth(), 1).getTime();
    const mois = liste.filter((r) => new Date(r.dateCreation).getTime() >= debut);
    const compter = (garder: (r: Reservation) => boolean) => new Set(mois.filter(garder).map((r) => r.panier)).size;
    return [
      { nom: 'Réservations reçues', valeur: compter(() => true) },
      { nom: 'Remises aux clients', valeur: compter((r) => r.statut === 'RETIREE') },
      { nom: 'Non retirées', valeur: compter((r) => r.statut === 'EXPIREE' && !!r.dateLimiteRetrait) },
      { nom: 'Refusées', valeur: compter((r) => r.statut === 'REFUSEE') },
    ];
  });

  private readonly demandes = charger(() => this.pharmacies.demandes(), 30_000);
  protected readonly attendus = computed(() => new Map(this.demandes.donnees()?.map((d) => [d.medicamentId, d.clients])));
  protected readonly absents = computed(() => {
    const stocks = this.stocks.donnees() ?? [];
    return (this.demandes.donnees() ?? [])
      .filter((d) => !stocks.some((s) => s.medicamentId === d.medicamentId))
      .map((d) => `${this.medicaments.libelle(d.medicamentId)} (${this.clients(d.clients)})`)
      .join(', ');
  });

  protected clients(n: number): string {
    return n > 1 ? `${n} clients attendent` : '1 client attend';
  }

  protected readonly aCommander = computed(() =>
    this.stocks.donnees()?.filter((s) => etatStock(s) !== 'EN_STOCK').sort((a, b) => a.quantite - b.quantite),
  );
  protected readonly titre = computed(() => {
    const liste = this.enAttente();
    const n = liste && regrouper(liste).length;
    if (n === undefined) return 'Tableau de bord';
    return n === 0 ? 'Aucune demande en attente' : `${n} réservation${n > 1 ? 's' : ''} à confirmer`;
  });
}
