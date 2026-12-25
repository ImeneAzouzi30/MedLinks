import { Component, computed, effect, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ComptePharmacien } from '../modeles';
import { CreationPharmacien } from './creation-pharmacien';

/** L'administrateur choisit le compte à qui la pharmacie appartient, parmi les pharmaciens qui n'en ont pas. */
@Component({
  selector: 'app-choix-pharmacien',
  imports: [CreationPharmacien, FormsModule],
  template: `
    <label class="champ">Compte du pharmacien
      <select name="proprietaire" [disabled]="!libres().length" [(ngModel)]="compte" (blur)="quitte.emit()" [attr.aria-invalid]="!!faute()">
        <option [ngValue]="null">{{ libres().length ? 'Choisissez un compte' : comptes() ? 'Aucun pharmacien disponible' : 'Chargement…' }}</option>
        @for (c of libres(); track c.id) {<option [ngValue]="c.id">{{ c.prenom }} {{ c.nom }} ({{ c.email }})</option>}
      </select>
      @if (faute()) {<span class="faute">{{ faute() }}</span>}
    </label>
    <p class="gris">{{ comptes() && !libres().length ? 'Tous les pharmaciens ont déjà une pharmacie.' : 'Seuls les pharmaciens sans pharmacie sont proposés.' }}
      <button class="lien" type="button" (click)="creation.set(true)">Créer un compte pharmacien</button>
    </p>
    @if (creation()) {<app-creation-pharmacien (ferme)="fermer($event)" />}
  `,
  styles: `
    :host { display: block; flex: 1 1 100%; }
    p { margin: 8px 0 0; }
  `,
})
export class ChoixPharmacien {
  readonly comptes = input<ComptePharmacien[]>();
  readonly faute = input<string>();
  readonly compte = model<number | null>(null);
  readonly quitte = output<void>();
  /** Un compte vient d'être créé : la liste est à relire. */
  readonly cree = output<void>();
  protected readonly creation = signal(false);
  private readonly nouveau = signal<number | undefined>(undefined);
  protected readonly libres = computed(() => (this.comptes() ?? []).filter((c) => c.libre));

  constructor() {
    // le compte créé est choisi dès qu'il est dans la liste relue
    effect(() => {
      const id = this.nouveau();
      if (id && this.libres().some((c) => c.id === id)) {
        this.nouveau.set(undefined);
        this.compte.set(id);
      }
    });
  }

  protected fermer(id: number | undefined): void {
    this.creation.set(false);
    if (!id) return;
    this.nouveau.set(id);
    this.cree.emit();
  }
}
