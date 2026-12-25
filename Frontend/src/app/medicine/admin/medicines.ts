import { Component } from '@angular/core';
import { Attente } from '../../partage/attente';
import { Icon } from '../shared/icon';
import { MedicineCard } from '../shared/medicine-card';
import { MedicineForm } from '../shared/medicine-form';
import { CatalogBase } from '../core/catalog.base';

@Component({
  selector: 'app-admin-medicines',
  imports: [Attente, Icon, MedicineCard, MedicineForm],
  template: `
    <header class="head">
      <div><h1>Médicaments</h1><p class="muted">{{ rows().length }} résultat(s)</p></div>
      <button class="btn primary" (click)="open(null)"><app-icon name="plus" /> Ajouter un médicament</button>
    </header>
  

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
        <app-medicine-card [m]="m" [base]="base">
          <button class="btn primary" (click)="open(m)" [attr.aria-label]="'Modifier ' + m.name"><app-icon name="edit" /> Modifier</button>
          <button class="btn danger icon" (click)="remove(m)" [attr.aria-label]="'Supprimer ' + m.name" title="Supprimer"><app-icon name="trash" /></button>
        </app-medicine-card>
      } @empty { <p class="panel muted">Aucun médicament trouvé.</p> }
    </section>
  }@if (formOpen()) {
    <app-medicine-form [medicine]="editing()" (closed)="formOpen.set(false)" (saved)="onSaved($event)" />
  }`,
})
export class AdminMedicines extends CatalogBase {
  protected base = '/administrateur';
}
