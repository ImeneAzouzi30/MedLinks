import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../auth.service';
import { environment } from '../../environments/environment';

export type StatutOrdonnance = 'PENDING' | 'VALIDATED' | 'REJECTED';

export interface OrdonnanceItem {
  medicineId: number;
  prescribedQuantity: number;
  durationInDays: number;
  pharmacyId?: number;
  itemStatus?: 'PENDING' | 'VALIDATED' | 'REJECTED';
}

export interface Ordonnance {
  id: string;
  patientId: number;
  doctorName: string;
  issueDate: string;
  validationStatus: StatutOrdonnance;
  rejectionReason?: string;
  createdAt: string;
  decidedAt?: string;
  items: OrdonnanceItem[];
}

export interface PageOrdonnance {
  content: Ordonnance[];
  totalElements: number;
  totalPages: number;
  number: number;
}

export interface OrdonnanceCreateRequest {
  doctorName: string;
  issueDate: string;
  items: OrdonnanceItem[];
}

@Injectable({ providedIn: 'root' })
export class OrdonnanceService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/prescription-service/api/prescriptions`;

  private headers(): HttpHeaders {
    const profil = this.auth.profil();
    if (!profil) return new HttpHeaders();
    const role = profil.role === 'PHARMACIEN' ? 'PHARMACIST' : profil.role;
    return new HttpHeaders({
      'X-User-Id': String(profil.id),
      'X-User-Role': role,
    });
  }

  mesOrdonnances(page = 0, size = 10): Observable<PageOrdonnance> {
    return this.http.get<PageOrdonnance>(this.url, { headers: this.headers(), params: { page, size } });
  }

  lire(id: string): Observable<Ordonnance> {
    return this.http.get<Ordonnance>(`${this.url}/${id}`, { headers: this.headers() });
  }

  /** Le fichier déposé : lisible par son client, et par les pharmacies qui ont une réservation avec cette ordonnance. */
  document(id: string): Observable<Blob> {
    return this.http.get(`${this.url}/${id}/document`, { headers: this.headers(), responseType: 'blob' });
  }

  enAttente(): Observable<Ordonnance[]> {
    return this.http.get<Ordonnance[]>(`${this.url}/pending`, { headers: this.headers() });
  }

  statut(id: string): Observable<{ validationStatus: StatutOrdonnance }> {
    return this.http.get<{ validationStatus: StatutOrdonnance }>(`${this.url}/${id}/status`, { headers: this.headers() });
  }

  /**
   * Create a new prescription — multipart/form-data:
   * - file  : the scanned prescription document
   * - data  : JSON blob with doctorName, issueDate, items[]
   */
  creer(data: OrdonnanceCreateRequest, file: File): Observable<Ordonnance> {
    const form = new FormData();
    form.append('file', file, file.name);
    form.append('data', JSON.stringify(data));
    return this.http.post<Ordonnance>(this.url, form, { headers: this.headers() });
  }

  supprimer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`, { headers: this.headers() });
  }

  validerItem(prescriptionId: string, medicineId: number): Observable<Ordonnance> {
    return this.http.patch<Ordonnance>(`${this.url}/${prescriptionId}/items/${medicineId}/validate`, {}, { headers: this.headers() });
  }

  refuserItem(prescriptionId: string, medicineId: number, reason: string): Observable<Ordonnance> {
    return this.http.patch<Ordonnance>(`${this.url}/${prescriptionId}/items/${medicineId}/reject`, { reason }, { headers: this.headers() });
  }
}
