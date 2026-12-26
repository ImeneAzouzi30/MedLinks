import { Component, computed, inject, input, output } from '@angular/core';
import { Reservation } from '../modeles';
import { charger } from '../services/chargement';
import { horaires, jourHeure } from '../services/formats';
import { MedicamentService } from '../services/medicament.service';
import { PharmacieService } from '../services/pharmacie.service';
import { Badge } from './badge';
import { Fenetre } from './fenetre';
import { VoirOrdonnance } from './voir-ordonnance';

/** Tout ce que contient une réservation : médicaments, quantités, pharmacie et ordonnances. */
@Component({
  selector: 'app-detail-reservation',
  imports: [Badge, Fenetre, VoirOrdonnance],
  template: `
    <app-fenetre [titre]="'Réservation ' + premiere().panier" (ferme)="ferme.emit()">
      <p class="gris">Demandée {{ jourHeure(premiere().dateCreation) }}</p>
      @if (client()) {<h3>Client</h3><p>{{ client() }}</p>}
      <h3>Pharmacie</h3>
      @if (pharmacie.donnees(); as p) {
        <p><strong>{{ p.nom }}</strong><br />{{ p.adresse }}, {{ p.ville }}<br />{{ horaires(p) }}@if (p.telephone) {<br />Tél. <a [href]="'tel:' + p.telephone">{{ p.telephone }}</a>}</p>
      } @else {
        <p>{{ pharmacie.erreur() ? 'Pharmacie n° ' + premiere().pharmacieId : 'Chargement…' }}</p>
      }
      <h3>{{ lignes().length > 1 ? lignes().length + ' médicaments' : 'Médicament' }}</h3>
      <ul class="sans-puces">
        @for (r of lignes(); track r.id) {
          <li>
            <div><strong>{{ medicaments.libelle(r.medicamentId) }}</strong><span>{{ medicaments.quantite(r.medicamentId, r.quantite) }}{{ medicaments.get(r.medicamentId).surOrdonnance ? ', sur ordonnance' : ', sans ordonnance' }}</span></div>
            <app-badge [nom]="r.statut" />
            @if (refusable() && enAttente() > 1 && r.statut === 'EN_ATTENTE') {<button class="lien rouge" type="button" (click)="refuser.emit(r)" [attr.aria-label]="'Refuser seulement ' + medicaments.libelle(r.medicamentId)">Refuser celui-ci</button>}
            @if (r.motifRefus) {<p>Motif : {{ r.motifRefus }}</p>}
          </li>
        }
      </ul>
      @if (ordonnances().length || sansOrdonnance()) {
        <h3>{{ ordonnances().length > 1 ? ordonnances().length + ' ordonnances attachées' : 'Ordonnance attachée' }}</h3>
        <ul class="sans-puces">
          @for (o of ordonnances(); track o.id) {
            <li><div>Pour {{ o.pour }}</div><app-voir-ordonnance [id]="o.id" /></li>
          }
          @if (sansOrdonnance(); as noms) {<li><div>Aucune ordonnance jointe pour {{ noms }}</div></li>}
        </ul>
      }
      <div class="actions-fenetre"><button class="btn" type="button" (click)="ferme.emit()">Fermer</button></div>
    </app-fenetre>
  `,
  styles: `
    h3 { margin: 18px 0 6px; font-size: 17px; }
    p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 10px 0; border-bottom: 1px solid var(--ligne); }
    li > div { flex: 1 1 180px; min-width: 0; overflow-wrap: anywhere; }
    li strong, li span { display: block; }
    li > p { flex: 1 1 100%; }
  `,
})
export class DetailReservation {
  /** Lignes d'un même panier. */
  readonly lignes = input.required<Reservation[]>();
  /** Nom du client, affiché au pharmacien. */
  readonly client = input('');
  /** Le pharmacien peut refuser un médicament en gardant les autres. */
  readonly refusable = input(false);
  readonly refuser = output<Reservation>();
  readonly ferme = output<void>();

  private readonly pharmacies = inject(PharmacieService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly horaires = horaires;
  protected readonly jourHeure = jourHeure;
  protected readonly premiere = computed(() => this.lignes()[0]);
  protected readonly enAttente = computed(() => this.lignes().filter((r) => r.statut === 'EN_ATTENTE').length);
  private readonly pharmacieId = computed(() => this.premiere().pharmacieId);
  protected readonly pharmacie = charger(() => this.pharmacies.get(this.pharmacieId()));

  protected readonly ordonnances = computed(() =>
    [...new Set(this.lignes().flatMap((r) => r.ordonnanceId ?? []))].map((id) => ({
      id,
      pour: this.noms(this.lignes().filter((r) => r.ordonnanceId === id)),
    })));
  protected readonly sansOrdonnance = computed(() =>
    this.noms(this.lignes().filter((r) => !r.ordonnanceId && this.medicaments.get(r.medicamentId).surOrdonnance)));

  private noms(lignes: Reservation[]): string {
    return lignes.map((r) => this.medicaments.libelle(r.medicamentId)).join(', ');
  }
}
