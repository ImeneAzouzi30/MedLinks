import { Component, inject, input, output, signal } from '@angular/core';
import { Pharmacie } from '../modeles';
import { messageErreur } from '../services/chargement';
import { PharmacieService } from '../services/pharmacie.service';
import { Fenetre } from './fenetre';

/** Désactive ou réactive une pharmacie, sans rien supprimer. */
@Component({
  selector: 'app-activation-pharmacie',
  imports: [Fenetre],
  template: `
    @let p = pharmacie();
    <div>
      <strong>{{ p.actif ? 'Pharmacie active' : 'Pharmacie désactivée' }}</strong>
      <p>{{ p.actif ? 'Une fermeture temporaire ? Désactivez-la : rien n’est supprimé.' : 'Les clients ne la voient plus et ne peuvent pas réserver.' }}</p>
      @if (erreur() && !confirmation()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
    </div>
    @if (p.actif) {
      <button class="btn clair" type="button" [disabled]="envoi()" (click)="confirmation.set(true)">Désactiver</button>
    } @else {
      <button class="btn" type="button" [disabled]="envoi()" (click)="changer(true)">Réactiver</button>
    }
    @if (confirmation()) {
      <app-fenetre [titre]="'Désactiver ' + p.nom + ' ?'" (ferme)="fermer()">
        <p>Les clients ne la verront plus et ne pourront plus réserver. Son stock et ses réservations en cours sont conservés.</p>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="fermer()">Annuler</button>
          <button class="btn danger" type="button" [disabled]="envoi()" (click)="changer(false)">Désactiver</button>
        </div>
      </app-fenetre>
    }
  `,
  host: { class: 'bloc' },
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
    :host > div { flex: 1 1 200px; }
    strong { font-size: 18px; color: var(--nuit); }
    div > p { margin: 4px 0 0; color: var(--gris); }
  `,
})
export class ActivationPharmacie {
  readonly pharmacie = input.required<Pharmacie>();
  readonly change = output<void>();
  private readonly service = inject(PharmacieService);
  protected readonly confirmation = signal(false);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected fermer(): void {
    this.confirmation.set(false);
    this.erreur.set('');
  }

  protected changer(actif: boolean): void {
    this.envoi.set(true);
    this.erreur.set('');
    this.service.changerActivation(this.pharmacie().id, actif).subscribe({
      next: () => {
        this.envoi.set(false);
        this.confirmation.set(false);
        this.change.emit();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
