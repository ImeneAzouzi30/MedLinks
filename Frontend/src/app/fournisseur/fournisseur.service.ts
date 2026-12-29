import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, of, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

export type TypeFournisseur = 'LABORATOIRE' | 'SOLIDAIRE';
export type StatutValidation = 'EN_ATTENTE' | 'VALIDE' | 'REFUS';

export interface Fournisseur {
  nom: string;
  type: TypeFournisseur;
  telephone: string;
  gouvernorat: string;
  statut: StatutValidation;
  motifRefus: string | null;
}

export type FournisseurSaisie = Pick<Fournisseur, 'nom' | 'type' | 'telephone' | 'gouvernorat'>;

/** Profil du fournisseur connecté : le serveur le retrouve par le jeton, sans id. */
@Injectable({ providedIn: 'root' })
export class FournisseurService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/approvisionnement-service/api/fournisseurs`;

  /** `null` quand le profil n'est pas encore créé. */
  monProfil(): Observable<Fournisseur | null> {
    return this.http.get<Fournisseur>(`${this.url}/me`).pipe(
      catchError((e: unknown) => {
        // le message distingue « pas de profil » d'une route absente de la Gateway
        const absent = e instanceof HttpErrorResponse && e.status === 404 && /profil/i.test(e.error?.message ?? '');
        return absent ? of(null) : throwError(() => e);
      }),
    );
  }

  creer(f: FournisseurSaisie): Observable<Fournisseur> {
    return this.http.post<Fournisseur>(`${this.url}/ajout`, f);
  }

  /** Tous les profils fournisseur, réservés à l'espace administrateur. */
  listerPourAdministrateur(): Observable<Fournisseur[]> {
    return this.http.get<Fournisseur[]>(`${this.url}/show`);
  }

  valider(nom: string): Observable<Fournisseur> {
    return this.http.patch<Fournisseur>(`${this.url}/valider`, null, { params: { nom } });
  }

  desactiver(nom: string): Observable<Fournisseur> {
    return this.http.patch<Fournisseur>(`${this.url}/desactiver`, null, { params: { nom } });
  }

  modifier(f: FournisseurSaisie): Observable<Fournisseur> {
    return this.http.put<Fournisseur>(`${this.url}/me`, f);
  }

  supprimer(): Observable<void> {
    return this.http.delete<void>(`${this.url}/me`);
  }
}