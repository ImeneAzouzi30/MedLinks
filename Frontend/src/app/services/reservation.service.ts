import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../auth.service';
import { environment } from '../../environments/environment';
import { NotificationReservation, Reservation, StatistiquesReservations } from '../modeles';
import { LignePanier } from './panier.service';

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/reservation-service/api/reservations`;

  /** Un ou plusieurs médicaments d'une même pharmacie, sous un seul code. Tout est réservé, ou rien. */
  creer(pharmacieId: number, lignes: LignePanier[]): Observable<Reservation[]> {
    return this.http.post<Reservation[]>(`${this.url}/panier`, { userId: this.auth.profil()!.id, pharmacieId, lignes });
  }

  duClient(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(this.url, { params: { userId: this.auth.profil()!.id } });
  }

  dePharmacie(pharmacieId: number): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(this.url, { params: { pharmacieId } });
  }

  /** Pour l'administrateur seulement. */
  statistiques(): Observable<StatistiquesReservations> {
    return this.http.get<StatistiquesReservations>(`${this.url}/statistiques`);
  }

  /** Toute la liste est réservée à l'administrateur. */
  toutesPourAdministrateur(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.url}/admin`);
  }

  /** Confirme tout ce qui est en attente sous ce code. */
  confirmer(code: string): Observable<unknown> {
    return this.http.patch(`${this.url}/panier/${code}`, { confirmee: true });
  }

  refuser(code: string, motifRefus: string): Observable<unknown> {
    return this.http.patch(`${this.url}/panier/${code}`, { confirmee: false, motifRefus });
  }

  /** Un seul médicament du panier : les autres restent en attente. */
  refuserLigne(id: number, motifRefus: string): Observable<unknown> {
    return this.http.patch(`${this.url}/${id}`, { confirmee: false, motifRefus });
  }

  /** Les boîtes ont été données au client. */
  remettre(code: string): Observable<unknown> {
    return this.http.patch(`${this.url}/panier/${code}/remise`, {});
  }

  /** Après confirmation, par la pharmacie : le client lit le motif. */
  annulerParPharmacie(code: string, motif: string): Observable<unknown> {
    return this.http.patch(`${this.url}/panier/${code}/annulation`, { motif });
  }

  /** Notifications d'une pharmacie, ou du client si aucune n'est indiquée. */
  notifications(pharmacieId?: number): Observable<NotificationReservation[]> {
    const params: Record<string, number> = pharmacieId ? { pharmacieId } : { userId: this.auth.profil()!.id };
    return this.http.get<NotificationReservation[]>(`${this.url}/notifications`, { params });
  }

  lireNotification(id: number): Observable<NotificationReservation> {
    return this.http.patch<NotificationReservation>(`${this.url}/notifications/${id}/lue`, {});
  }

  /** Un seul médicament, le reste du panier est gardé. */
  annulerLigne(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /** Retire des réservations terminées de la liste du client. */
  masquer(ids: number[]): Observable<void> {
    return this.http.patch<void>(`${this.url}/masquage`, { ids });
  }

  annuler(code: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/panier/${code}`);
  }
}
