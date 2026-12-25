import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { MedicineForm } from '../shared/medicine-form';
import { CatalogBase } from '../core/catalog.base';

@Component({
  selector: 'app-admin-medicines',
  imports: [RouterLink, Icon, MedicineForm],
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
    <section class="panel table">
      <table>
        <thead><tr><th>Médicament</th><th>Laboratoire</th><th>Catégorie</th><th>Ordonnance</th><th>État</th><th>Actions</th></tr></thead>
        <tbody>
          @for (m of rows(); track m.id) {
            <tr>
              <td>@if (m.imageUrl) { <img [src]="m.imageUrl" alt="" width="48" height="48" style="object-fit:contain;float:left;margin-right:10px"> }<a [routerLink]="['/administrateur/medicaments', m.id]"><b>{{ m.name }} {{ m.dosage }}</b></a><small>{{ m.activeIngredient }}, {{ m.form }}</small></td>
              <td data-titre="Laboratoire">{{ m.laboratory || '—' }}</td>
              <td data-titre="Catégorie">{{ m.category || '—' }}</td>
              <td data-titre="Ordonnance">{{ m.prescriptionRequired ? 'Requise' : 'Non' }}</td>
              <td data-titre="État"><span class="tag" [class.green]="m.status === 'ACTIVE'" [class.red]="m.status !== 'ACTIVE'">{{ m.status === 'ACTIVE' ? 'Actif' : 'Arrêté' }}</span></td>
              <td class="nowrap"><button class="link" (click)="open(m)">Modifier</button> <button class="link red" (click)="remove(m)">Supprimer</button></td>
            </tr>
          } @empty { <tr><td colspan="6">Aucun médicament trouvé.</td></tr> }
        </tbody>
      </table>
    </section>
  }@if (formOpen()) {
    <app-medicine-form [medicine]="editing()" (closed)="formOpen.set(false)" (saved)="onSaved($event)" />
  }`,
})
export class AdminMedicines extends CatalogBase {
  protected base = '/administrateur';
}
