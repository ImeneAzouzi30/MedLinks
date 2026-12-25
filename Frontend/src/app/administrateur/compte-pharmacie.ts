import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Pharmacie } from '../modeles';
import { ChoixPharmacien } from '../partage/choix-pharmacien';
import { charger, messageErreur } from '../services/chargement';
import { CompteService } from '../services/compte.service';
import { PharmacieService } from '../services/pharmacie.service';

/** À quel compte appartient la pharmacie ; sans compte, l'administrateur la rattache à un pharmacien. */
@Component({
  selector: 'app-compte-pharmacie',
  imports: [ChoixPharmacien],
  template: `
    <h2>Compte MedLinks</h2>
    @if (comptes.donnees()) {
      @if (titulaire(); as t) {
        <p>Cette pharmacie appartient à <strong>{{ t.prenom }} {{ t.nom }}</strong> ({{ t.email }}), qui la gère depuis son espace.</p>
      } @else {
        <p class="faute">Aucun pharmacien ne peut gérer cette pharmacie : son compte n’existe pas ou n’a plus le rôle « Pharmacien ».</p>
        <app-choix-pharmacien [comptes]="comptes.donnees()" [(compte)]="choix" (cree)="comptes.relancer()" />
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <button class="btn" type="button" [disabled]="!choix() || envoi()" (click)="rattacher()">Rattacher à ce pharmacien</button>
      }
    } @else if (comptes.erreur()) {
      <p class="erreur-champ">{{ comptes.erreur() }} <button class="lien" type="button" (click)="comptes.relancer()">Réessayer</button></p>
    } @else {<p class="gris">Chargement…</p>}
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 24px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    h2 { margin: 0; font-size: 26px; }
    p { margin: 0; overflow-wrap: anywhere; }
    app-choix-pharmacien { align-self: stretch; flex: none; }
  `,
})
export class ComptePharmacie {
  readonly pharmacie = input.required<Pharmacie>();
  readonly change = output<void>();
  private readonly service = inject(PharmacieService);
  private readonly listeComptes = inject(CompteService).pharmaciens();
  protected readonly comptes = charger(() => this.listeComptes);
  protected readonly titulaire = computed(() => this.comptes.donnees()?.find((c) => c.id === this.pharmacie().proprietaireId));
  protected readonly choix = signal<number | null>(null);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected rattacher(): void {
    this.envoi.set(true);
    this.erreur.set('');
    this.service.rattacher(this.pharmacie().id, this.choix()!).subscribe({
      next: () => {
        this.envoi.set(false);
        this.change.emit();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
