import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Medicine } from '../medicine/core/models';
import { Pack } from '../medicine/shared/pack';
import { Offre, StatutOffre } from './offre.service';
import { medicamentDe } from './photo-offre';

const STATUTS: Record<StatutOffre, [string, string]> = {
  ACTIVE: ['Disponible', 'green'],
  EPUISEE: ['Épuisée', 'amber'],
  RETIREE: ['Retirée', 'red'],
  EXPIREE: ['Expirée', 'red'],
};

/** Une offre, présentée comme une carte du catalogue ; les boutons se placent dans le contenu. */
@Component({
  selector: 'app-carte-offre',
  imports: [DatePipe, DecimalPipe, Pack, RouterLink],
  template: `
    @if (medicament(); as m) {
      <a class="photo" [routerLink]="['/medicaments', m.id]" [attr.aria-label]="'Fiche de ' + m.name"><app-pack [m]="m" /></a>
    } @else {
      <div class="photo vide">Pas de photo</div>
    }
    <span class="cat">{{ offre().fournisseurNom }}</span>
    <h2>{{ offre().medicamentNom || 'Médicament retiré du catalogue' }}</h2>
    <strong class="prix">{{ offre().prixUnitaire ? (offre().prixUnitaire | number: '1.3-3') + ' DT' : 'Don' }}</strong>
    <small>{{ offre().quantiteDisponible }} disponibles, expire le {{ offre().dateExpiration | date: 'dd/MM/yyyy' }}</small>
    <span class="tag" [class]="'tag ' + statuts[offre().statut][1]">{{ statuts[offre().statut][0] }}</span>
    <div class="actions"><ng-content /></div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; padding: 12px; border-radius: 26px; background: #e9f5fa; box-shadow: var(--shadow); transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
    .photo { align-self: stretch; box-sizing: border-box; height: 190px; padding: 14px; margin-bottom: 14px; border-radius: 18px; background: #fff; overflow: hidden; }
    .photo app-pack { height: 100%; }
    .vide { display: grid; place-items: center; color: var(--muted); }
    .cat { padding-inline: 4px; font-size: 13px; font-weight: 700; color: var(--blue); }
    h2 { margin: 4px 0 2px; padding-inline: 4px; font-size: 18px; overflow-wrap: anywhere; }
    .prix { padding-inline: 4px; font-size: 20px; color: var(--navy); }
    small { padding-inline: 4px; margin-bottom: 12px; color: var(--muted); }
    .tag { margin: auto 0 14px 4px; }
    .actions { align-self: stretch; display: flex; flex-wrap: wrap; gap: 8px; }
    .actions:empty { display: none; }
    @media (hover: hover) { :host:hover { transform: translateY(-6px); } }
  `,
})
export class CarteOffre {
  readonly offre = input.required<Offre>();
  readonly catalogue = input<Medicine[]>([]);
  protected readonly medicament = computed(() => medicamentDe(this.catalogue(), this.offre().medicamentNom));
  protected readonly statuts = STATUTS;
}