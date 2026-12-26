import { Component, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Icone } from '../partage/icone';

@Component({
  selector: 'app-formulaire-recherche',
  imports: [FormsModule, Icone],
  template: `
    <form class="formulaire" (ngSubmit)="chercher()">
      <label class="champ medicament">Médicament
        <input name="q" list="medicaments" autocomplete="off" placeholder="Nom du médicament" [(ngModel)]="texte" />
      </label>
      <label class="champ ville">Ville
        <input name="ville" placeholder="Toutes" [(ngModel)]="lieu" />
      </label>
      <button class="btn nuit"><app-icone nom="loupe" />Rechercher</button>
    </form>
  `,
  styles: `.medicament { flex-grow: 2; } .ville { flex-basis: 120px; } .btn { min-height: 46px; }
    @media (max-width: 600px) { form { gap: 12px; } .medicament { flex-basis: 100%; } }`,
})
export class FormulaireRecherche {
  readonly q = input('');
  readonly ville = input('');
  protected readonly texte = linkedSignal(() => this.q());
  protected readonly lieu = linkedSignal(() => this.ville());
  private readonly router = inject(Router);

  protected chercher(): void {
    this.router.navigate(['/recherche'], {
      queryParams: { q: this.texte().trim() || null, ville: this.lieu().trim() || null },
    });
  }
}
