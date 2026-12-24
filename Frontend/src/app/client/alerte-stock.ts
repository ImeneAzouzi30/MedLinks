import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { versConnexion } from '../garde-connexion';
import { messageErreur } from '../services/chargement';
import { MedicamentService } from '../services/medicament.service';
import { BoiteClient } from './boite-client';

/** Le client demande à être prévenu quand une pharmacie a de nouveau le médicament. */
@Component({
  selector: 'app-alerte-stock',
  imports: [RouterLink],
  template: `
    <div role="status">
      @if (alerte()) {
        <h2>Vous serez prévenu</h2>
        <p>Dès qu’une pharmacie a de nouveau {{ medicaments.libelle(medicamentId()) }}, vous recevez une notification sur MedLinks.</p>
      } @else {
        <h2>Voulez-vous être prévenu de son retour ?</h2>
        <p>Nous surveillons toutes les pharmacies et vous envoyons une notification sur MedLinks dès que l’une d’elles l’a en stock.</p>
      }
    </div>
    @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
    <div class="rangee">
      @if (alerte(); as a) {
        <a class="btn" routerLink="/notifications">Voir mes alertes</a>
        <button class="btn clair" type="button" [disabled]="envoi()" (click)="annuler(a.id)">Annuler l’alerte</button>
      } @else {
        <button class="btn" type="button" [disabled]="envoi()" (click)="creer()">{{ !auth.profil() ? 'Se connecter pour être prévenu' : envoi() ? 'Envoi…' : 'Me prévenir' }}</button>
      }
      <ng-content />
    </div>
  `,
  styles: `h2 { margin: 0; font-size: 24px; } p { margin: 10px 0 20px; max-width: 620px; font-size: 18px; line-height: 1.55; }`,
})
export class AlerteStock {
  readonly medicamentId = input.required<number>();
  private readonly boite = inject(BoiteClient);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly alerte = computed(() => this.boite.enAttente().find((a) => a.medicamentId === this.medicamentId()));
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected creer(): void {
    if (!this.auth.estConnecte()) {
      this.router.navigateByUrl(versConnexion(this.router, this.router.url));
      return;
    }
    this.envoyer(this.boite.alerter(this.medicamentId()));
  }

  protected annuler(id: number): void {
    this.envoyer(this.boite.annulerAlerte(id));
  }

  private envoyer(requete: ReturnType<BoiteClient['alerter']>): void {
    this.envoi.set(true);
    this.erreur.set('');
    requete.subscribe({
      next: () => this.envoi.set(false),
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
