import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Message } from '../modeles';
import { jourHeure } from '../services/formats';
import { Attente } from './attente';
import { Avis } from './avis';

/** Toutes les notifications conservées, lues ou non. */
@Component({
  selector: 'app-liste-notifications',
  imports: [Attente, Avis, RouterLink],
  template: `
    @if (erreur()) {
      <app-avis titre="Notifications indisponibles" [texte]="erreur()">
        <button class="btn danger" type="button" (click)="relancer.emit()">Réessayer</button>
      </app-avis>
    }
    @if (messages(); as liste) {
      @if (nonLues().length > 1) {
        <button class="btn clair" type="button" (click)="lu.emit(nonLues())">Tout marquer comme lu</button>
      }
      <ul>
        @for (m of liste; track m.cle) {
          <li [class.lue]="m.lue">
            <div class="texte">
              <h2 [class]="m.ton">{{ m.titre }}</h2>
              <p>{{ m.texte }}</p>
              <span class="gris">{{ jourHeure(m.date) }}{{ m.lue ? '' : ', non lue' }}</span>
            </div>
            <a class="lien" [routerLink]="m.lien" [queryParams]="m.parametres" (click)="m.lue || lu.emit([m])">{{ m.action }}</a>
            @if (!m.lue) {<button class="btn clair" type="button" (click)="lu.emit([m])">Marquer comme lue</button>}
          </li>
        } @empty {
          <li class="vide">Aucune notification.</li>
        }
      </ul>
    } @else if (!erreur()) {
      <app-attente titre="Chargement des notifications" />
    }
  `,
  styles: `
    app-avis { margin-bottom: 20px; }
    ul { margin: 0; padding: 8px 26px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); list-style: none; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; padding: 18px 0; border-bottom: 1px solid var(--ligne); }
    li:last-child { border-bottom: 0; }
    .texte { flex: 1 1 280px; min-width: 0; }
    h2 { margin: 0; font-size: 20px; }
    h2.succes { color: #0a5637; }
    h2.alerte { color: var(--rouge); }
    .lue h2 { font-weight: 400; }
    p { margin: 4px 0; overflow-wrap: anywhere; }
  `,
})
export class ListeNotifications {
  readonly messages = input<Message[]>();
  readonly erreur = input('');
  readonly lu = output<Message[]>();
  readonly relancer = output<void>();
  protected readonly jourHeure = jourHeure;
  protected readonly nonLues = computed(() => this.messages()?.filter((m) => !m.lue) ?? []);
}
