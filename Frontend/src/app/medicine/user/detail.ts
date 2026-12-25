import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Attente } from '../../partage/attente';
import { Icon } from '../shared/icon';
import { Pack } from '../shared/pack';
import { Pills } from '../shared/art';
import { DetailBase } from '../core/detail.base';

@Component({
  selector: 'app-user-detail',
  imports: [Attente, RouterLink, Icon, Pack, Pills],
  template: `
  <a class="back" routerLink="/medicaments"><app-icon name="back" /> Retour au catalogue</a>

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
          <a class="btn primary" routerLink="/recherche" [queryParams]="{ q: (m.name + ' ' + m.dosage).trim() }">Voir les pharmacies</a>
        }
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
            <a [routerLink]="['/medicaments', a.alternativeId]">
              <b>{{ a.alternativeName }}</b>
              <span class="muted">{{ a.alternativeDosage }} · {{ a.alternativeForm }}{{ a.reason ? ' · ' + a.reason : '' }}</span>
            </a>
          </div>
        } @empty { <p class="muted">Aucun substitut enregistré.</p> }
      </section>
    </div>
  } @else {
    <app-attente titre="Ouverture de la fiche" />
  }`,
})
export class UserDetail extends DetailBase {
  protected base = '';
}
