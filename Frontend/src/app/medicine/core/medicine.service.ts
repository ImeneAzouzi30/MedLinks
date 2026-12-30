import { environment } from '../../../environments/environment';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { map, tap } from 'rxjs';
import { Alternative, Medicine, MedicineRequest, RechercheUrgente } from './models';

@Injectable({ providedIn: 'root' })
export class MedicineService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/api/medicines`;

  /** Change après chaque ajout, modification ou suppression : le reste du site relit alors le catalogue. */
  readonly version = signal(0);

  findAll() { return this.http.get<Medicine[]>(this.url).pipe(map(l => l.map(avecPhoto))); }
  findById(id: number) { return this.http.get<Medicine>(`${this.url}/${id}`).pipe(map(avecPhoto)); }
  search(by: 'name' | 'activeIngredient', value: string) {
    return this.http.get<Medicine[]>(`${this.url}/search`, { params: new HttpParams().set(by, value) }).pipe(map(l => l.map(avecPhoto)));
  }
  create(body: MedicineRequest) { return this.http.post<Medicine>(this.url, body).pipe(map(avecPhoto), tap(() => this.change())); }
  update(id: number, body: MedicineRequest) { return this.http.put<Medicine>(`${this.url}/${id}`, body).pipe(map(avecPhoto), tap(() => this.change())); }
  delete(id: number) { return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.change())); }
  retirer(id: number, motif: string) {
    return this.http.put<Medicine>(`${this.url}/${id}/retirer`, { motif }).pipe(map(avecPhoto), tap(() => this.change()));
  }
  rechercheUrgente(id: number, lat: number, lng: number) {
    return this.http.get<RechercheUrgente>(`${this.url}/${id}/recherche-urgente`, { params: { lat, lng } });
  }
  private change() { this.version.update(n => n + 1); }

  alternatives(id: number) { return this.http.get<Alternative[]>(`${this.url}/${id}/alternatives`); }
  addAlternative(id: number, alternativeId: number, reason: string | null) {
    return this.http.post<Alternative>(`${this.url}/${id}/alternatives`, { alternativeId, reason });
  }
  removeAlternative(id: number, alternativeId: number) {
    return this.http.delete<void>(`${this.url}/${id}/alternatives/${alternativeId}`);
  }
}

/** Le serveur donne le chemin de la photo ; elle passe par la passerelle. */
function avecPhoto(m: Medicine): Medicine {
  return m.imageUrl?.startsWith('/') ? { ...m, imageUrl: environment.apiUrl + m.imageUrl } : m;
}

/** Transforme une erreur ProblemDetail (RFC 7807) du backend en message lisible. */
export function errorMessage(e: HttpErrorResponse): string {
  if (e.status === 0 || e.status >= 500 && !e.error?.detail) {
    return 'Le catalogue ne répond pas. Réessayez dans quelques minutes.';
  }
  const fields = e.error?.errors ? Object.values(e.error.errors).join(', ') : '';
  switch (e.status) {
    case 404: return 'Élément introuvable.';
    case 409: return e.error?.detail || 'Cet élément existe déjà.';
    default: return fields || e.error?.detail || 'Une erreur est survenue.';
  }
}
