import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Message } from '../modeles';

interface NotificationOffre {
  id: number;
  type: 'NOUVELLE_OFFRE' | 'OFFRE_EPUISEE' | 'OFFRE_RESERVEE' | 'RESERVATION_ANNULEE' | 'CONFIRMEE' | 'REFUSEE';
  titre: string;
  texte: string;
  date: string;
  lue: boolean;
}

/** Notifications créées par l'approvisionnement à partir des événements RabbitMQ. */
@Injectable({ providedIn: 'root' })
export class NotificationsOffres {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/approvisionnement-service/api/notifications`;

  lister() {
    return this.http.get<NotificationOffre[]>(this.url).pipe(map((liste) => liste.map(enMessage)));
  }

  lire(id: number) {
    return this.http.patch<void>(`${this.url}/${id}/lue`, {});
  }
}

function enMessage(n: NotificationOffre): Message {
  const pharmacien = sessionStorage.getItem('role')?.includes('PHARMAC') ?? false;
  const offres = pharmacien ? '/pharmacien/offres' : '/offres';
  const [lien, action] =
    n.type === 'OFFRE_RESERVEE' || n.type === 'RESERVATION_ANNULEE'
      ? ['/fournisseur/reservations', 'Voir les réservations']
      : n.type === 'OFFRE_EPUISEE'
      ? ['/fournisseur', 'Voir mes offres']
      : n.type === 'NOUVELLE_OFFRE'
        ? [offres, 'Voir les offres']
        : [pharmacien ? '/pharmacien/offres-reservees' : '/reservations', 'Voir mes réservations'];
  const ton = n.type === 'REFUSEE' || n.type === 'OFFRE_EPUISEE' ? 'alerte' : n.type === 'CONFIRMEE' || n.type === 'OFFRE_RESERVEE' ? 'succes' : 'info';
  return { cle: `offre-${n.id}`, id: n.id, origine: 'offre', ton, titre: n.titre, texte: n.texte, date: n.date, lue: n.lue, lien, action };
}