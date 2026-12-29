import { Component, ElementRef, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { allerALaFaute, TELEPHONE } from '../partage/saisie';
import { Fournisseur, FournisseurSaisie, TypeFournisseur } from './fournisseur.service';

export const GOUVERNORATS = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan',
  'Kasserine', 'Kébili', 'Le Kef', 'Mahdia', 'La Manouba', 'Médenine', 'Monastir', 'Nabeul',
  'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
];

/** Fiche saisie par le fournisseur : même formulaire pour la création et la modification. */
@Component({
  selector: 'app-formulaire-fournisseur',
  imports: [FormsModule],
  template: `
    <form class="bloc formulaire" (ngSubmit)="soumettre()">
      <label class="champ">Nom
        <input name="nom" maxlength="100" [(ngModel)]="nom" [attr.aria-invalid]="!!fautes()['nom']" />
        @if (fautes()['nom']; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">Type
        <select name="type" [(ngModel)]="type">
          <option value="LABORATOIRE">Laboratoire</option>
          <option value="SOLIDAIRE">Solidaire</option>
        </select>
      </label>
      <label class="champ">Téléphone
        <input name="telephone" type="tel" [(ngModel)]="telephone" [attr.aria-invalid]="!!fautes()['telephone']" />
        @if (fautes()['telephone']; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">Gouvernorat
        <select name="gouvernorat" [(ngModel)]="gouvernorat" [attr.aria-invalid]="!!fautes()['gouvernorat']">
          <option value="">Choisir…</option>
          @for (g of gouvernorats; track g) {<option [value]="g">{{ g }}</option>}
        </select>
        @if (fautes()['gouvernorat']; as f) {<span class="faute">{{ f }}</span>}
      </label>

      @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
      @if (message()) {<p class="message" role="status">{{ message() }}</p>}

      <div class="rangee actions">
        <button class="btn" type="submit" [disabled]="envoi()">{{ action() }}</button>
        <ng-content />
      </div>
    </form>
  `,
  styles: `
    .actions, .erreur-champ, .message { flex-basis: 100%; margin: 0; }
    .message { font-weight: 700; color: #0a5637; }
  `,
})
export class FormulaireFournisseur implements OnInit {
  readonly initial = input<Fournisseur | null>(null);
  readonly action = input.required<string>();
  readonly envoi = input(false);
  readonly erreur = input('');
  readonly message = input('');
  readonly soumis = output<FournisseurSaisie>();

  private readonly zone = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly gouvernorats = GOUVERNORATS;
  protected readonly fautes = signal<Record<string, string>>({});
  protected nom = '';
  protected type: TypeFournisseur = 'LABORATOIRE';
  protected telephone = '';
  protected gouvernorat = '';

  // rempli une seule fois : la relecture périodique n'écrase pas la saisie en cours
  ngOnInit(): void {
    const f = this.initial();
    if (!f) return;
    this.nom = f.nom;
    this.type = f.type;
    this.telephone = f.telephone;
    this.gouvernorat = GOUVERNORATS.find((g) => g.toLowerCase() === f.gouvernorat.toLowerCase()) ?? '';
  }

  protected soumettre(): void {
    const saisie: FournisseurSaisie = {
      nom: this.nom.trim(),
      type: this.type,
      telephone: this.telephone.replace(/\s/g, ''),
      gouvernorat: this.gouvernorat,
    };
    const fautes: Record<string, string> = {};
    if (!saisie.nom) fautes['nom'] = 'Le nom est obligatoire.';
    if (!TELEPHONE.test(saisie.telephone)) fautes['telephone'] = 'Numéro à 8 chiffres.';
    if (!saisie.gouvernorat) fautes['gouvernorat'] = 'Choisissez un gouvernorat.';
    this.fautes.set(fautes);
    if (Object.keys(fautes).length) {
      allerALaFaute(this.zone.nativeElement);
      return;
    }
    this.soumis.emit(saisie);
  }
}