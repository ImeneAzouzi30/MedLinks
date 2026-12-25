import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { combineLatest, map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ComptePharmacien } from '../modeles';
import { PharmacieService } from './pharmacie.service';

export interface NouveauPharmacien {
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  motDePasse: string;
}

/** Comptes vus par l'administrateur. */
@Injectable({ providedIn: 'root' })
export class CompteService {
  private readonly http = inject(HttpClient);
  private readonly pharmacies = inject(PharmacieService);
  private readonly url = `${environment.apiUrl}/user/api/users`;

  /** Tous les pharmaciens ; `libre` : sans pharmacie, un compte n'en a qu'une. */
  pharmaciens(): Observable<ComptePharmacien[]> {
    return combineLatest([
      this.http.get<(ComptePharmacien & { role: string })[]>(this.url),
      this.pharmacies.lister(),
    ]).pipe(map(([comptes, pharmacies]) => comptes
      .filter((c) => c.role === 'PHARMACIEN')
      .map((c) => ({ ...c, libre: !pharmacies.some((p) => p.proprietaireId === c.id) }))));
  }

  /** Le mot de passe provisoire n'est gardé nulle part : il est affiché une fois à l'administrateur. */
  creerPharmacien(c: NouveauPharmacien): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(this.url, { ...c, role: 'PHARMACIEN' });
  }
}
