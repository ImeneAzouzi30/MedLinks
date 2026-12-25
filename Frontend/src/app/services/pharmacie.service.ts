import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth.service';
import { AlerteStock, DecisionPharmacie, DemandeStock, Dossier, Lieu, Pharmacie, PharmacieRequest, Piece, StatutPharmacie, Stock, TypePiece } from '../modeles';

@Injectable({ providedIn: 'root' })
export class PharmacieService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/api/pharmacies`;

  lister(filtres: { ville?: string; statut?: StatutPharmacie; actif?: boolean } = {}): Observable<Pharmacie[]> {
    return this.http.get<Pharmacie[]>(this.url, { params: sansVide(filtres) });
  }

  get(id: number): Observable<Pharmacie> {
    return this.http.get<Pharmacie>(`${this.url}/${id}`);
  }

  dossier(id: number): Observable<Dossier> {
    return this.http.get<Dossier>(`${this.url}/${id}/dossier`);
  }

  disponibilites(medicamentId: number, ville?: string): Observable<Lieu[]> {
    return this.http
      .get<(Omit<Lieu, 'id'> & { pharmacieId: number })[]>(`${this.url}/disponibilites`, {
        params: sansVide({ medicamentId, ville }),
      })
      .pipe(map((liste) => liste.map((d) => ({ ...d, id: d.pharmacieId }))));
  }

  creer(p: PharmacieRequest): Observable<Pharmacie> {
    return this.http.post<Pharmacie>(this.url, p);
  }

  modifier(id: number, p: PharmacieRequest): Observable<Pharmacie> {
    return this.http.put<Pharmacie>(`${this.url}/${id}`, p);
  }

  rattacher(id: number, proprietaireId: number): Observable<Pharmacie> {
    return this.http.patch<Pharmacie>(`${this.url}/${id}/proprietaire`, { proprietaireId });
  }

  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  valider(id: number): Observable<Pharmacie> {
    return this.http.patch<Pharmacie>(`${this.url}/${id}/validate`, { valide: true });
  }

  rejeter(id: number, motifRejet: string): Observable<Pharmacie> {
    return this.http.patch<Pharmacie>(`${this.url}/${id}/validate`, { valide: false, motifRejet });
  }

  notifications(id: number): Observable<DecisionPharmacie[]> {
    return this.http.get<DecisionPharmacie[]>(`${this.url}/${id}/notifications`);
  }

  lireNotification(id: number, notificationId: number): Observable<DecisionPharmacie> {
    return this.http.patch<DecisionPharmacie>(`${this.url}/${id}/notifications/${notificationId}/lue`, {});
  }

  pieces(id: number): Observable<Piece[]> {
    return this.http.get<Piece[]>(`${this.url}/${id}/pieces`);
  }

  deposerPiece(id: number, type: TypePiece, fichier: File): Observable<Piece> {
    const corps = new FormData();
    corps.append('type', type);
    corps.append('fichier', fichier);
    return this.http.post<Piece>(`${this.url}/${id}/pieces`, corps);
  }

  /** Fichier privé : lu avec le jeton, il ne s'ouvre pas par une simple adresse. */
  lirePiece(id: number, pieceId: number): Observable<Blob> {
    return this.http.get(`${this.url}/${id}/pieces/${pieceId}`, { responseType: 'blob' });
  }

  /** Alertes du client connecté. */
  alertes(): Observable<AlerteStock[]> {
    return this.http.get<AlerteStock[]>(`${this.url}/alertes`, { params: { userId: this.auth.profil()!.id } });
  }

  /** Clients en attente, toutes pharmacies confondues. */
  demandes(): Observable<DemandeStock[]> {
    return this.http.get<DemandeStock[]>(`${this.url}/alertes/demandes`);
  }

  creerAlerte(medicamentId: number): Observable<AlerteStock> {
    return this.http.post<AlerteStock>(`${this.url}/alertes`, { userId: this.auth.profil()!.id, medicamentId });
  }

  lireAlerte(id: number): Observable<AlerteStock> {
    return this.http.patch<AlerteStock>(`${this.url}/alertes/${id}/lue`, {});
  }

  annulerAlerte(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/alertes/${id}`);
  }

  changerActivation(id: number, actif: boolean): Observable<Pharmacie> {
    return this.http.patch<Pharmacie>(`${this.url}/${id}/activation`, { actif });
  }

  changerGarde(id: number, gardeActive: boolean): Observable<Pharmacie> {
    return this.http.patch<Pharmacie>(`${this.url}/${id}/garde`, { gardeActive });
  }

  stocks(id: number): Observable<Stock[]> {
    return this.http.get<Stock[]>(`${this.url}/${id}/stocks`);
  }

  ajouterStock(id: number, s: Pick<Stock, 'medicamentId' | 'quantite' | 'seuilCritique'>): Observable<Stock> {
    return this.http.post<Stock>(`${this.url}/${id}/stocks`, s);
  }

  modifierStock(id: number, medicamentId: number, s: Partial<Pick<Stock, 'quantite' | 'seuilCritique'>>): Observable<Stock> {
    return this.http.patch<Stock>(`${this.url}/${id}/stocks/${medicamentId}`, s);
  }

  retirerStock(id: number, medicamentId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/stocks/${medicamentId}`);
  }
}

function sansVide(o: Record<string, string | number | boolean | undefined>): Record<string, string | number | boolean> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as Record<string, string | number | boolean>;
}
