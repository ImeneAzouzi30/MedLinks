import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Fenetre } from './fenetre';
import { allerALaFaute } from './saisie';

/** Refus ou rejet : le motif est obligatoire. */
@Component({
  selector: 'app-fenetre-motif',
  imports: [Fenetre, FormsModule],
  template: `
    <app-fenetre [titre]="titre()" (ferme)="ferme.emit()">
      <p>{{ explication() }}</p>
      <form (ngSubmit)="valider()">
        <label class="champ">{{ libelle() }}<input name="motif" maxlength="255" [(ngModel)]="motif" [attr.aria-invalid]="manque()" />@if (manque()) {<span class="faute">Écrivez le motif : la personne concernée le lira.</span>}</label>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="ferme.emit()">Retour</button>
          <button class="btn danger" [disabled]="envoi()">{{ action() }}</button>
        </div>
      </form>
    </app-fenetre>
  `,
})
export class FenetreMotif {
  readonly titre = input.required<string>();
  readonly explication = input.required<string>();
  readonly libelle = input.required<string>();
  readonly action = input.required<string>();
  readonly erreur = input('');
  readonly envoi = input(false);
  readonly confirme = output<string>();
  readonly ferme = output<void>();
  protected readonly motif = signal('');
  private readonly tente = signal(false);
  protected readonly manque = computed(() => this.tente() && !this.motif().trim());
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  protected valider(): void {
    const motif = this.motif().trim();
    this.tente.set(true);
    if (!motif) allerALaFaute(this.hote.nativeElement);
    if (motif && !this.envoi()) this.confirme.emit(motif);
  }
}
