import { environment } from '../../../environments/environment';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Alternative, Medicine, MedicineRequest } from './models';

@Injectable({ providedIn: 'root' })
export class MedicineService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/api/medicines`;

  findAll() { return this.http.get<Medicine[]>(this.url); }
  findById(id: number) { return this.http.get<Medicine>(`${this.url}/${id}`); }
  search(by: 'name' | 'activeIngredient', value: string) {
    return this.http.get<Medicine[]>(`${this.url}/search`, { params: new HttpParams().set(by, value) });
  }
  create(body: MedicineRequest) { return this.http.post<Medicine>(this.url, body); }
  update(id: number, body: MedicineRequest) { return this.http.put<Medicine>(`${this.url}/${id}`, body); }
  delete(id: number) { return this.http.delete<void>(`${this.url}/${id}`); }

  alternatives(id: number) { return this.http.get<Alternative[]>(`${this.url}/${id}/alternatives`); }
  addAlternative(id: number, alternativeId: number, reason: string | null) {
    return this.http.post<Alternative>(`${this.url}/${id}/alternatives`, { alternativeId, reason });
  }
  removeAlternative(id: number, alternativeId: number) {
    return this.http.delete<void>(`${this.url}/${id}/alternatives/${alternativeId}`);
  }
}

/** Transforme une erreur ProblemDetail (RFC 7807) du backend en message lisible. */
export function errorMessage(e: HttpErrorResponse): string {
  if (e.status === 0 || e.status >= 500 && !e.error?.detail) {
    return 'Service injoignable. Vérifiez que Medicine Service (port 8092) et MySQL sont démarrés.';
  }
  const fields = e.error?.errors ? Object.values(e.error.errors).join(', ') : '';
  switch (e.status) {
    case 404: return 'Élément introuvable.';
    case 409: return 'Cet élément existe déjà.';
    default: return fields || e.error?.detail || 'Une erreur est survenue.';
  }
}
