import { Component } from '@angular/core';
import { MedicineCard } from '../shared/medicine-card';
import { Pills } from '../shared/art';
import { CatalogBase } from '../core/catalog.base';

@Component({
  selector: 'app-user-catalog',
  imports: [MedicineCard, Pills],
  template: `
    <header class="banner"><div><h1>Trouver un médicament</h1><p>{{ rows().length }} résultat(s)</p></div><app-pills /></header>
  

  <div class="toolbar">
    @for (s of statuses; track s.value) {
      <button class="chip" [class.on]="status() === s.value" [attr.aria-pressed]="status() === s.value" (click)="status.set(s.value)">{{ s.label }}</button>
    }
    <input #q type="search" class="grow" aria-label="Rechercher" [value]="query()"
      [placeholder]="by() === 'name' ? 'Rechercher par nom…' : 'Principe actif exact…'" (input)="setQuery(q.value)">
    <select aria-label="Critère de recherche" (change)="setBy($any($event.target).value)">
      <option value="name" [selected]="by() === 'name'">Par nom</option>
      <option value="activeIngredient" [selected]="by() === 'activeIngredient'">Par principe actif</option>
    </select>
    <select aria-label="Catégorie" (change)="category.set($any($event.target).value)">
      <option value="">Toutes les catégories</option>
      @for (c of categories(); track c) { <option [value]="c" [selected]="category() === c">{{ c }}</option> }
    </select>
    <select aria-label="Laboratoire" (change)="lab.set($any($event.target).value)">
      <option value="">Tous les laboratoires</option>
      @for (l of labs(); track l) { <option [value]="l" [selected]="lab() === l">{{ l }}</option> }
    </select>
  </div>

  @if (error()) {
    <div class="panel state"><p>{{ error() }}</p><button class="btn" (click)="reload()">Réessayer</button></div>
  } @else if (loading()) {
    <div class="panel state">Chargement…</div>
  } @else {
    <section class="panel list">
      @for (m of rows(); track m.id) { <app-medicine-card [m]="m" /> }
      @empty { <p class="muted">Aucun médicament trouvé. Essayez un autre nom ou retirez un filtre.</p> }
    </section>
  }

  `,
})
export class UserCatalog extends CatalogBase {
  protected base = '';
}
