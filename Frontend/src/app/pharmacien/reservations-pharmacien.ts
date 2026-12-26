import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StatutReservation } from '../modeles';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { EntetePage } from '../partage/entete-page';
import { charger } from '../services/chargement';
import { regrouper } from '../services/groupes';
import { ReservationService } from '../services/reservation.service';
import { PharmacieCourante } from './pharmacie-courante';
import { SansPharmacie } from './sans-pharmacie';
import { TableReservations } from './table-reservations';

type Onglet = StatutReservation | 'TOUTES';

@Component({
  selector: 'app-reservations-pharmacien',
  imports: [Attente, Avis, EntetePage, FormsModule, SansPharmacie, TableReservations],
  template: `
    @if (courante.pharmacie()) {
      <app-entete-page titre="Réservations" sousTitre="Le client présente son code au comptoir" />
      <div class="rangee entre outils">
        <div class="onglets" role="group" aria-label="Filtrer par statut">
          @for (o of onglets; track o.valeur) {
            <button class="btn" type="button" [attr.aria-pressed]="!code() && onglet() === o.valeur" (click)="choisir(o.valeur)">{{ o.texte }}@if (nombres()[o.valeur]; as n) {<span class="nombre">{{ n }}</span>}</button>
          }
        </div>
        <form class="formulaire" (ngSubmit)="verifier()">
          <label class="champ">Code du client<input name="code" placeholder="R-XXXXXXXX" autocomplete="off" [ngModel]="saisie()" (ngModelChange)="saisie.set($event); faute.set('')" [attr.aria-invalid]="!!faute()" />@if (faute()) {<span class="faute">{{ faute() }}</span>}</label>
          <button class="btn clair">Vérifier</button>
        </form>
      </div>
      @if (visibles(); as liste) {
        <app-table-reservations [reservations]="liste" [toutes]="reservations.donnees()" [vide]="messageVide()" (change)="reservations.relancer()" />
      } @else if (reservations.erreur()) {
        <app-avis titre="Réservations indisponibles" [texte]="reservations.erreur()">
          <button class="btn danger" type="button" (click)="reservations.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Chargement des réservations" />
      }
    } @else {
      <app-sans-pharmacie />
    }
  `,
  styles: `.nombre { min-width: 24px; padding: 1px 6px; box-sizing: border-box; border-radius: 99px; background: var(--clair); color: var(--nuit); font-size: 14px; } .outils { align-items: flex-end; gap: 16px; margin-bottom: 20px; } form { flex: 0 1 360px; flex-wrap: nowrap; align-items: flex-start; } form .btn { margin-top: 26px; } form .btn { min-height: 46px; }`,
})
export class ReservationsPharmacien {
  private readonly service = inject(ReservationService);
  protected readonly courante = inject(PharmacieCourante);
  protected readonly onglets: { valeur: Onglet; texte: string }[] = [
    { valeur: 'EN_ATTENTE', texte: 'En attente' },
    { valeur: 'CONFIRMEE', texte: 'À remettre' },
    { valeur: 'RETIREE', texte: 'Remises' },
    { valeur: 'REFUSEE', texte: 'Refusées' },
    { valeur: 'TOUTES', texte: 'Toutes' },
  ];
  protected readonly onglet = signal<Onglet>('EN_ATTENTE');
  protected readonly saisie = signal('');
  protected readonly faute = signal('');
  protected readonly code = signal('');

  protected readonly reservations = charger(() => {
    const id = this.courante.pharmacieId();
    return id ? this.service.dePharmacie(id) : undefined;
  }, 10_000);

  protected readonly visibles = computed(() => {
    const onglet = this.onglet();
    const code = this.code();
    return this.reservations.donnees()?.filter((r) => (code ? r.panier === code || r.code === code : onglet === 'TOUTES' || r.statut === onglet));
  });
  /** Affichés sur les onglets où le pharmacien a quelque chose à faire. */
  protected readonly nombres = computed<Partial<Record<Onglet, number>>>(() => {
    const liste = this.reservations.donnees() ?? [];
    const compter = (s: StatutReservation) => regrouper(liste.filter((r) => r.statut === s)).length;
    return { EN_ATTENTE: compter('EN_ATTENTE'), CONFIRMEE: compter('CONFIRMEE') };
  });
  protected readonly messageVide = computed(() => {
    if (this.code()) return `Aucune réservation ${this.code()} dans votre pharmacie.`;
    if (this.onglet() !== 'EN_ATTENTE') return 'Aucune réservation ici.';
    return this.nombres().CONFIRMEE ? 'Aucune demande en attente. Les réservations confirmées sont dans « À remettre ».' : 'Aucune demande en attente.';
  });

  /** Pharmacie dont l'onglet de départ est déjà choisi : ensuite, seul le pharmacien en change. */
  private ouverte?: number;

  constructor() {
    effect(() => {
      const id = this.courante.pharmacieId();
      const liste = this.reservations.donnees();
      if (!id || !liste || this.ouverte === id || liste.some((r) => r.pharmacieId !== id)) return;
      this.ouverte = id;
      const { EN_ATTENTE, CONFIRMEE } = this.nombres();
      this.onglet.set(!EN_ATTENTE && CONFIRMEE ? 'CONFIRMEE' : 'EN_ATTENTE');
    });
  }

  protected verifier(): void {
    const code = this.saisie().trim().toUpperCase();
    this.faute.set(!code ? 'Écrivez le code du client.' : /^R-[A-Z2-9]{8}$/.test(code) ? '' : 'Un code s’écrit R- suivi de 8 caractères.');
    if (!this.faute()) this.code.set(code);
  }

  protected choisir(o: Onglet): void {
    this.onglet.set(o);
    this.code.set('');
    this.saisie.set('');
    this.faute.set('');
  }
}
