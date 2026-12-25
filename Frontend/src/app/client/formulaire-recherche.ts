import { afterNextRender, Component, ElementRef, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Icone } from '../partage/icone';

@Component({
  selector: 'app-formulaire-recherche',
  imports: [FormsModule, Icone],
  template: `
    <form class="formulaire" (ngSubmit)="chercher()">
      <label class="champ medicament">Médicament
        <input #champ name="q" list="medicaments" autocomplete="off" placeholder="Nom du médicament" [(ngModel)]="texte" (ngModelChange)="vide.set(false)" [attr.aria-invalid]="vide()" [attr.aria-describedby]="vide() ? 'recherche-vide' : null" />
      </label>
      <label class="champ ville">Ville (facultatif)
        <input name="ville" placeholder="Toutes" [(ngModel)]="lieu" />
      </label>
      <button class="btn nuit"><app-icone nom="loupe" />Rechercher</button>
      @if (vide()) {<span id="recherche-vide" class="conseil" role="status">Quel médicament cherchez-vous&nbsp;? Indiquez son nom et nous trouverons les pharmacies qui l’ont.</span>}
    </form>
  `,
  styles: `.conseil { flex-basis: 100%; box-sizing: border-box; padding: 10px 16px; border-radius: 18px; background: var(--pale); color: var(--fonce); font-size: 15px; line-height: 1.45; } .champ [aria-invalid='true'] { border-color: var(--bleu); } .medicament { flex-grow: 2; } .ville { flex-basis: 120px; } .btn { min-height: 46px; }
    @media (max-width: 600px) { form { gap: 12px; } .medicament { flex-basis: 100%; } }`,
})
export class FormulaireRecherche {
  readonly q = input('');
  readonly ville = input('');
  protected readonly texte = linkedSignal(() => this.q());
  protected readonly lieu = linkedSignal(() => this.ville());
  private readonly router = inject(Router);

  protected readonly vide = signal(false);
  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');

  constructor() {
    // arrivée depuis une recherche effacée : message affiché, ville gardée
    const etat = this.router.getCurrentNavigation()?.extras.state;
    if (etat?.['rechercheVide']) {
      this.lieu.set(etat['ville']);
      this.vide.set(true);
    }
    afterNextRender(() => {
      if (this.vide()) this.champ().nativeElement.focus();
    });
  }

  protected chercher(): void {
    if (!this.texte().trim()) {
      // les anciens résultats ne correspondent plus à rien : retour à l'accueil
      if (this.router.url.split(/[?#]/)[0] !== '/') {
        this.router.navigate(['/'], { state: { rechercheVide: true, ville: this.lieu().trim() } });
        return;
      }
      this.vide.set(true);
      this.champ().nativeElement.focus();
      return;
    }
    this.router.navigate(['/recherche'], {
      queryParams: { q: this.texte().trim(), ville: this.lieu().trim() || null },
    });
  }
}
