import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Medicine } from '../core/models';
import { Pack } from './pack';

/** Ligne de médicament (côté utilisateur). */
@Component({
  selector: 'app-medicine-card',
  imports: [RouterLink, Pack],
  template: `
  <a class="med" [routerLink]="['/medicaments', m().id]">
    <span class="thumb"><app-pack [m]="m()" /></span>
    <span class="grow"><b>{{ m().name }} {{ m().dosage }}</b><small>{{ m().activeIngredient }}, {{ m().form }}</small></span>
    @if (m().status === 'DISCONTINUED') { <span class="tag red">Arrêté</span> }
    @else if (m().prescriptionRequired) { <span class="tag amber">Sur ordonnance</span> }
    @else { <span class="tag green">Sans ordonnance</span> }
    <span class="btn">Voir la fiche</span>
  </a>`,
})
export class MedicineCard {
  m = input.required<Medicine>();
}
