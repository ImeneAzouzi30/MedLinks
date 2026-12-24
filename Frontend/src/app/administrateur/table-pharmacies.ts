import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pharmacie } from '../modeles';
import { Badge } from '../partage/badge';

/** Liste de pharmacies ; la décision se prend dans le dossier de chacune. */
@Component({
  selector: 'app-table-pharmacies',
  imports: [Badge, RouterLink],
  template: `
    <div class="defile">
      <table class="tableau">
        <thead><tr><th scope="col">Pharmacie</th><th scope="col">Adresse</th><th scope="col">Type</th><th scope="col">Statut</th><th scope="col">Dossier</th></tr></thead>
        <tbody>
          @for (p of pharmacies(); track p.id) {
            <tr>
              <th scope="row">{{ p.nom }}</th>
              <td data-titre="Adresse">{{ p.adresse }}, {{ p.ville }}</td>
              <td data-titre="Type"><app-badge [nom]="p.typePharmacie" /></td>
              <td data-titre="Statut">
                <div class="rangee"><app-badge [nom]="p.statut" />@if (!p.actif) {<app-badge nom="DESACTIVEE" />}</div>
                @if (p.statut === 'REJETEE' && p.motifRejet) {<div class="motif">{{ p.motifRejet }}</div>}
              </td>
              <td>
                <a [class]="p.statut === 'EN_ATTENTE' ? 'btn' : 'lien'" [routerLink]="['/administrateur/pharmacies', p.id]" [attr.aria-label]="(p.statut === 'EN_ATTENTE' ? 'Examiner ' : 'Ouvrir le dossier de ') + p.nom">{{ p.statut === 'EN_ATTENTE' ? 'Examiner' : 'Ouvrir' }}</a>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="5" class="vide">{{ vide() }}</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `.motif { margin-top: 5px; max-width: 240px; overflow-wrap: anywhere; }`,
})
export class TablePharmacies {
  readonly pharmacies = input.required<Pharmacie[]>();
  readonly vide = input('Aucune pharmacie.');
}
