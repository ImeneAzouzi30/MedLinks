import { Component, inject, signal } from '@angular/core';
import { Bandeau } from '../partage/bandeau';
import { ListeNotifications } from '../partage/liste-notifications';
import { messageErreur } from '../services/chargement';
import { jourHeure } from '../services/formats';
import { MedicamentService } from '../services/medicament.service';
import { BoiteClient } from './boite-client';

@Component({
  selector: 'app-notifications-client',
  imports: [Bandeau, ListeNotifications],
  template: `
    <app-bandeau titre="Notifications" sousTitre="Vos réservations et le retour des médicaments attendus" />
    <div class="cadre page pile">
      @if (boite.enAttente(); as alertes) {
        @if (alertes.length) {
          <section>
            <h2 class="titre-section">Médicaments attendus</h2>
            <ul class="sans-puces">
              @for (a of alertes; track a.id) {
                <li>
                  <div><strong>{{ medicaments.libelle(a.medicamentId) }}</strong><span class="gris">Alerte créée {{ jourHeure(a.dateCreation) }}</span></div>
                  <button class="btn clair" type="button" [attr.aria-label]="'Annuler l’alerte pour ' + medicaments.libelle(a.medicamentId)" (click)="annuler(a.id)">Annuler l’alerte</button>
                </li>
              }
            </ul>
            @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
          </section>
        }
      }
      <app-liste-notifications [messages]="boite.messages()" [erreur]="boite.erreur()" (lu)="boite.lire($event)" (relancer)="boite.relire()" />
    </div>
  `,
  styles: `
    li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; padding: 14px 24px; margin-bottom: 14px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); }
    strong { display: block; font-size: 18px; color: var(--nuit); }
  `,
})
export class NotificationsClient {
  protected readonly boite = inject(BoiteClient);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly jourHeure = jourHeure;
  protected readonly erreur = signal('');

  protected annuler(id: number): void {
    this.erreur.set('');
    this.boite.annulerAlerte(id).subscribe({ error: (e: unknown) => this.erreur.set(messageErreur(e)) });
  }
}
