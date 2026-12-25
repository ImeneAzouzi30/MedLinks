import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Medicine } from '../core/models';
import { Pack } from './pack';

/** Carte d'un médicament ; les boutons sont donnés par la page qui l'affiche. */
@Component({
  selector: 'app-medicine-card',
  imports: [RouterLink, Pack],
  template: `
  <a class="photo" [routerLink]="[base() + '/medicaments', m().id]" tabindex="-1" aria-hidden="true"><app-pack [m]="m()" /></a>
  <span class="cat">{{ m().category || 'Médicament' }}</span>
  <h2><a [routerLink]="[base() + '/medicaments', m().id]">{{ m().name }} {{ m().dosage }}</a></h2>
  <small>{{ m().activeIngredient }}, {{ m().form }}</small>
  @if (m().status === 'DISCONTINUED') { <span class="tag red">Arrêté</span> }
  @else if (m().prescriptionRequired) { <span class="tag amber">Sur ordonnance</span> }
  @else { <span class="tag green">Sans ordonnance</span> }
  <div class="actions"><ng-content /></div>`,
})
export class MedicineCard {
  m = input.required<Medicine>();
  /** Début de l'adresse de la fiche : vide pour le client, « /administrateur » pour l'administrateur. */
  base = input('');
}
