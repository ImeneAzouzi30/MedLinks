import { afterNextRender, Component, ElementRef, input, output, viewChild } from '@angular/core';

let numero = 0;

/** Fenêtre de confirmation ou de saisie. Échap et « Annuler » émettent `ferme`. */
@Component({
  selector: 'app-fenetre',
  template: `
    <dialog #d [attr.aria-labelledby]="id" (cancel)="$event.preventDefault(); ferme.emit()">
      <h2 [id]="id">{{ titre() }}</h2>
      <ng-content />
    </dialog>
  `,
  styles: `
    dialog { width: calc(100% - 40px); max-width: 520px; box-sizing: border-box; padding: 28px; border: 0; border-radius: 38px; background: var(--pate); box-shadow: 0 30px 60px -12px rgb(3 4 94 / 0.5), inset 5px 5px 10px #fff, inset -7px -8px 16px rgb(0 119 182 / 0.15); color: var(--texte); animation: ouvre 0.22s var(--rebond) both; }
    dialog::backdrop { background: rgb(3 4 94 / 0.5); }
    h2 { margin: 0 0 12px; font-size: 26px; line-height: 1.3; overflow-wrap: anywhere; }
    @keyframes ouvre { from { opacity: 0; transform: scale(0.92); } }
  `,
})
export class Fenetre {
  readonly titre = input.required<string>();
  readonly ferme = output<void>();
  protected readonly id = `fenetre-${++numero}`;
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('d');

  constructor() {
    afterNextRender(() => this.dialogue().nativeElement.showModal());
  }
}
