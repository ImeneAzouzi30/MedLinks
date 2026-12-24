import { Injectable, signal } from '@angular/core';
import { Position } from './adresse.service';

/** Position du client, demandée au navigateur. Elle n'est ni enregistrée ni envoyée. */
@Injectable({ providedIn: 'root' })
export class PositionClient {
  readonly position = signal<Position | undefined>(undefined);
  readonly enCours = signal(false);
  readonly erreur = signal('');

  demander(): void {
    this.erreur.set('');
    if (!navigator.geolocation) {
      this.erreur.set('Votre navigateur ne donne pas la position. Cherchez par ville.');
      return;
    }
    this.enCours.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.enCours.set(false);
        this.position.set({ latitude: coords.latitude, longitude: coords.longitude });
      },
      (e) => {
        this.enCours.set(false);
        this.erreur.set(e.code === e.PERMISSION_DENIED
          ? 'Position refusée. Autorisez-la dans le navigateur ou cherchez par ville.'
          : 'Position introuvable. Réessayez ou cherchez par ville.');
      },
      { timeout: 15_000, maximumAge: 60_000 },
    );
  }
}
