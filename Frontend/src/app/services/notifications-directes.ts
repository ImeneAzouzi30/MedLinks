import { effect, signal, untracked } from '@angular/core';
import { environment } from '../../environments/environment';

/** Fermée par le serveur : jeton refusé ou expiré, réessayer ne sert à rien. */
const REFUSEE = 1008;
const REPRISE = 5_000;

/**
 * Connexion WebSocket ouverte avec Reservation_service tant que `abonne` donne un client ou une pharmacie.
 * Le signal rendu change à chaque notification reçue : la page relit alors ses données, sans attendre.
 * Si la connexion coupe, elle reprend seule ; la relecture régulière continue entre-temps.
 * À appeler dans un constructeur ou un champ de classe.
 */
export function notificationsDirectes(abonne: () => { userId: number } | { pharmacieId: number } | undefined) {
  const recues = signal(0);

  effect((nettoyer) => {
    const suivi = abonne();
    if (!suivi) return;
    let connexion: WebSocket;
    let reprise: ReturnType<typeof setTimeout>;
    let coupee = false;

    const ouvrir = () => {
      connexion = new WebSocket(`${environment.apiUrl.replace(/^http/, 'ws')}/reservation-service/ws/notifications`);
      // le jeton part dans le premier message : une adresse, elle, resterait dans les journaux
      connexion.onopen = () => connexion.send(JSON.stringify({ jeton: sessionStorage.getItem('token'), ...suivi }));
      connexion.onmessage = () => recues.update((n) => n + 1);
      connexion.onclose = (e) => {
        if (coupee || e.code === REFUSEE) return;
        reprise = setTimeout(() => {
          ouvrir();
          // une notification a pu arriver pendant la coupure
          recues.update((n) => n + 1);
        }, REPRISE);
      };
    };
    untracked(ouvrir);
    nettoyer(() => {
      coupee = true;
      clearTimeout(reprise);
      connexion.close();
    });
  });

  return recues.asReadonly();
}

/** Relit une liste à chaque notification reçue. */
export function relireSurNotification(recues: () => number, relire: () => void): void {
  effect(() => {
    if (recues()) untracked(relire);
  });
}
