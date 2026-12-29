import { Component, inject } from '@angular/core';
import { AuthService } from '../../auth.service';
import { RouterLink } from '@angular/router';
import { Attente } from '../../partage/attente';
import { Icon } from '../shared/icon';
import { MedicineCard } from '../shared/medicine-card';
import { Pills } from '../shared/art';
import { CatalogBase } from '../core/catalog.base';

@Component({
  selector: 'app-user-catalog',
  imports: [Attente, Icon, MedicineCard, Pills, RouterLink],
  template: `
    <header class="banner"><div><h1>Trouver un médicament</h1><p>{{ loading() ? 'Chargement…' : rows().length + ' résultat(s)' }}</p></div><app-pills /></header>
  

  <div class="toolbar">
    @for (s of statuses; track s.value) {
      <button class="chip" [class.on]="status() === s.value" [attr.aria-pressed]="status() === s.value" (click)="status.set(s.value)">{{ s.label }}</button>
    }
    <input #q type="search" class="grow" aria-label="Rechercher" [value]="query()"
      placeholder="Nom, dosage ou principe actif" (input)="query.set(q.value)">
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
    <app-attente titre="Chargement des médicaments" />
  } @else {
    <section class="cards">
      @for (m of rows(); track m.id) {
        <app-medicine-card [m]="m">
          @if (m.status === 'ACTIVE' && auth.estFournisseur()) {
            <a class="btn" [routerLink]="['/medicaments', m.id]">Voir la fiche</a>
          } @else if (m.status === 'ACTIVE') {
            <a class="btn primary" routerLink="/recherche" [queryParams]="{ q: m.name + ' ' + m.dosage }" [attr.aria-label]="'Réserver ' + m.name + ' : voir les pharmacies'"><app-icon name="cart" /> Réserver</a>
          } @else {
            <a class="btn" [routerLink]="['/medicaments', m.id]">Voir les substituts</a>
          }
        </app-medicine-card>
      } @empty { <p class="panel muted">Aucun médicament trouvé. Essayez un autre nom ou retirez un filtre.</p> }
    </section>
  }

  `,
})
export class UserCatalog extends CatalogBase {
  protected base = '';
  protected readonly auth = inject(AuthService);
}