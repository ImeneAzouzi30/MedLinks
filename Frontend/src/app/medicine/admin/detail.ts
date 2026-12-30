import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Attente } from '../../partage/attente';
import { Icon } from '../shared/icon';
import { MedicineForm } from '../shared/medicine-form';
import { Pack } from '../shared/pack';
import { Pills } from '../shared/art';
import { DetailBase } from '../core/detail.base';
import { errorMessage } from '../core/medicine.service';
import { Medicine } from '../core/models';

@Component({
  selector: 'app-admin-detail',
  imports: [Attente, RouterLink, Icon, MedicineForm, Pack, Pills],
  template: `
  <a class="back" routerLink="/administrateur/medicaments"><app-icon name="back" /> Retour au catalogue</a>

  @if (error()) {
    <div class="panel state">{{ error() }}</div>
  } @else if (medicine(); as m) {
    <header class="banner">
      <div>
        <h1>{{ m.name }} {{ m.dosage }}</h1>
        <p>{{ m.activeIngredient }}, {{ m.form }}</p>
        <span class="tag" [class.green]="m.status === 'ACTIVE'" [class.red]="m.status !== 'ACTIVE'">{{ m.status === 'ACTIVE' ? 'Actif' : 'Arrêté' }}</span>
      </div>
      <app-pills />
    </header>

    <div class="detail">
      <section class="panel soft">
        <span class="thumb big"><app-pack [m]="m" /></span>
        <h2>{{ m.prescriptionRequired ? 'Sur ordonnance' : 'Sans ordonnance' }}</h2>
        <p>{{ m.description || 'Aucune description.' }}</p>
        @if (m.status === 'ACTIVE') {
          @if (retrait() === m.id) {
            <label for="motif"><b>Motif de l’indisponibilité</b></label>
            <input #motif id="motif" maxlength="255" placeholder="Ex. arrêt de commercialisation" (input)="erreurRetrait.set('')">
            @if (erreurRetrait()) { <p class="err" role="alert">{{ erreurRetrait() }}</p> }
            <button class="btn block solid" [disabled]="envoi()" (click)="retirer(m, motif.value)">{{ envoi() ? 'Envoi en cours…' : 'Confirmer' }}</button>
            <button class="btn block" [disabled]="envoi()" (click)="retrait.set(null)">Annuler</button>
          } @else {
            <button class="btn block danger" (click)="retrait.set(m.id); erreurRetrait.set('')">Plus disponible en Tunisie</button>
          }
        }
        <button class="btn primary block" (click)="editing.set(true)"><app-icon name="edit" /> Modifier</button>
          <button class="btn block danger" (click)="remove(m)"><app-icon name="trash" /> Supprimer</button>
      </section>
      <section class="panel">
        <h2>Fiche</h2>
        <dl>
          <dt>Identifiant national</dt><dd>{{ m.nationalId || '—' }}</dd>
          <dt>Laboratoire</dt><dd>{{ m.laboratory || '—' }}</dd>
          <dt>Catégorie</dt><dd>{{ m.category || '—' }}</dd>
        </dl>
      </section>

      <section class="panel full">
        <h2>Substituts</h2>
        @for (a of alternatives(); track a.id) {
          <div class="list-row">
            <span class="thumb"><app-icon name="swap" /></span>
            <a [routerLink]="['/administrateur/medicaments', a.alternativeId]">
              <b>{{ a.alternativeName }}</b>
              <span class="muted">{{ a.alternativeDosage }} · {{ a.alternativeForm }}{{ a.reason ? ' · ' + a.reason : '' }}</span>
            </a>
            <button class="btn icon danger" aria-label="Retirer" title="Retirer" (click)="removeAlternative(a)"><app-icon name="trash" /></button>
          </div>
        } @empty { <p class="muted">Aucun substitut enregistré.</p> }

        <div class="add-alt">
          <select #pick aria-label="Médicament de substitution">
            <option value="">Choisir un médicament…</option>
            @for (c of candidates(); track c.id) {
              <option [value]="c.id">{{ c.name }} {{ c.dosage }} ({{ c.activeIngredient }})</option>
            }
          </select>
          <input #reason maxlength="255" placeholder="Motif (ex. même DCI)" aria-label="Motif">
          <button class="btn primary" (click)="addAlternative(pick.value, reason.value); pick.value = ''; reason.value = ''">
            <app-icon name="plus" /> Ajouter
          </button>
        </div>
      </section>
    </div>

    @if (editing()) {
      <app-medicine-form [medicine]="m" (closed)="editing.set(false)" (saved)="medicine.set($event); editing.set(false)" />
    }
  } @else {
    <app-attente titre="Ouverture de la fiche" />
  }`,
})
export class AdminDetail extends DetailBase {
  protected base = '/administrateur';

  protected readonly retrait = signal<number | null>(null);
  protected readonly envoi = signal(false);
  protected readonly erreurRetrait = signal('');

  protected retirer(m: Medicine, motif: string) {
    if (!motif.trim()) {
      this.erreurRetrait.set('Écrivez le motif avant de confirmer.');
      return;
    }
    this.envoi.set(true);
    this.erreurRetrait.set('');
    this.api.retirer(m.id, motif.trim()).subscribe({
      next: (r) => {
        this.medicine.set(r);
        this.retrait.set(null);
        this.envoi.set(false);
        this.ui.success('Médicament déclaré plus disponible en Tunisie.');
      },
      error: (e) => {
        this.envoi.set(false);
        this.erreurRetrait.set(`${errorMessage(e)} (code ${e.status})`);
      },
    });
  }
}
