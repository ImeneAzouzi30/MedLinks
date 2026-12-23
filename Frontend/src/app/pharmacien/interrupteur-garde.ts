import { Component, inject, input, signal } from '@angular/core';
import { Pharmacie } from '../modeles';
import { messageErreur } from '../services/chargement';
import { jourHeure } from '../services/formats';
import { PharmacieService } from '../services/pharmacie.service';
import { PharmacieCourante } from './pharmacie-courante';

/** Garde d'une pharmacie de jour ; une pharmacie de nuit n'en a pas. */
@Component({
  selector: 'app-interrupteur-garde',
  template: `
    @let p = pharmacie();
    <div>
      <strong id="garde">{{ p.gardeActive ? 'Garde activée' : 'Garde désactivée' }}</strong>
      <p>{{ p.gardeActive ? (p.gardeExpireLe ? 'Elle s’arrête ' + jourHeure(p.gardeExpireLe) + '.' : 'Elle dure jusqu’à ce que vous l’arrêtiez.') : 'Activez-la pour apparaître parmi les pharmacies de garde.' }}</p>
      @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
    </div>
    <button type="button" role="switch" aria-label="Pharmacie de garde" [attr.aria-checked]="p.gardeActive" [disabled]="envoi()" (click)="changer()"><span></span></button>
  `,
  host: { class: 'bloc' },
  styles: `
    :host { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
    strong { font-size: 18px; color: var(--nuit); }
    p { margin: 4px 0 0; color: var(--gris); }
    button { flex: none; width: 72px; height: 44px; padding: 5px; box-sizing: border-box; border: 0; border-radius: 22px; background: #6b7a90; box-shadow: var(--creux-couleur); cursor: pointer; transition: background 0.2s; }
    button[aria-checked='true'] { background: var(--bleu); }
    span { display: block; width: 34px; height: 34px; border-radius: 50%; background: #fff; box-shadow: 0 3px 6px rgb(3 4 94 / 0.4), inset -3px -3px 5px rgb(0 119 182 / 0.25); transition: transform 0.3s var(--rebond); }
    [aria-checked='true'] span { transform: translateX(28px); }
  `,
})
export class InterrupteurGarde {
  readonly pharmacie = input.required<Pharmacie>();
  private readonly service = inject(PharmacieService);
  private readonly courante = inject(PharmacieCourante);
  protected readonly jourHeure = jourHeure;
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected changer(): void {
    const p = this.pharmacie();
    this.envoi.set(true);
    this.erreur.set('');
    this.service.changerGarde(p.id, !p.gardeActive).subscribe({
      next: () => {
        this.envoi.set(false);
        this.courante.liste.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
