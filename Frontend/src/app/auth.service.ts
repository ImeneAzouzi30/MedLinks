import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, throwError } from 'rxjs';
import { environment } from '../environments/environment';

export interface ProfilUtilisateur {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string | null;
  role: string;
}

export interface ModificationProfil {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  motDePasse?: string;
}

interface ReponseConnexion {
  token: string;
  utilisateur: ProfilUtilisateur;
}

export type RoleCompte = 'PATIENT' | 'FOURNISSEUR' | 'PHARMACIEN';

export interface CompteRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  telephone: string;
  role: RoleCompte;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private readonly profilCourant = signal<ProfilUtilisateur | null>(this.lireProfil());
  readonly profil = this.profilCourant.asReadonly();

  login(email: string, motDePasse: string) {
    return this.http
      .post<ReponseConnexion>(`${environment.apiUrl}/user/api/auth/login`, { email, motDePasse })
      .pipe(
        tap((r) => {
          sessionStorage.setItem('token', r.token);
          sessionStorage.setItem('role', r.utilisateur.role);
          const profil: ProfilUtilisateur = {
            id: r.utilisateur.id,
            prenom: r.utilisateur.prenom,
            nom: r.utilisateur.nom,
            email: r.utilisateur.email,
            telephone: r.utilisateur.telephone ?? null,
            role: r.utilisateur.role,
          };
          this.profilCourant.set(profil);
          this.enregistrerProfil(profil);
        }),
      );
  }

  demanderReinitialisationMotDePasse(email: string) {
    return this.http.post<void>(`${environment.apiUrl}/user/api/auth/forgot-password`, { email });
  }

  estConnecte(): boolean {
    return !!sessionStorage.getItem('token');
  }

  estAdministrateur(): boolean {
    return this.estConnecte() && sessionStorage.getItem('role') === 'ADMIN';
  }

  estFournisseur(): boolean {
    return this.estConnecte() && sessionStorage.getItem('role') === 'FOURNISSEUR';
  }

  estPharmacien(): boolean {
    return this.estConnecte() && sessionStorage.getItem('role') === 'PHARMACIEN';
  }

  /** Page de travail d'un professionnel ; rien pour un patient. */
  readonly espace = computed(() => ({ ADMIN: '/administrateur', PHARMACIEN: '/pharmacien', FOURNISSEUR: '/fournisseur' } as Record<string, string>)[this.profil()?.role ?? '']);

  /** Demandée par l'utilisateur : le serveur refuse ensuite ce jeton. */
  deconnecter(): void {
    if (this.estConnecte()) {
      this.http.post(`${environment.apiUrl}/user/api/auth/logout`, null).subscribe({ error: () => undefined });
    }
    this.fermerSession();
  }

  fermerSession(): void {
    for (const cle of [
      'token',
      'role',
      'utilisateurId',
      'utilisateurPrenom',
      'utilisateurNom',
      'utilisateurEmail',
      'utilisateurTelephone',
    ]) {
      sessionStorage.removeItem(cle);
    }
    this.profilCourant.set(null);
  }

  creerCompte(compte: CompteRequest) {
    return this.http.post<void>(`${environment.apiUrl}/user/api/users`, compte);
  }

  modifierProfil(modification: ModificationProfil) {
    const profilActuel = this.profilCourant();
    if (!profilActuel) {
      return throwError(() => new Error('Reconnectez-vous pour modifier votre profil.'));
    }
    return this.http.put<void>(`${environment.apiUrl}/user/api/users`, modification).pipe(
      tap(() => {
        const misAJour: ProfilUtilisateur = {
          ...profilActuel,
          prenom: modification.prenom,
          nom: modification.nom,
          email: modification.email,
          telephone: modification.telephone || null,
        };
        this.profilCourant.set(misAJour);
        this.enregistrerProfil(misAJour);
      }),
    );
  }

  private enregistrerProfil(profil: ProfilUtilisateur): void {
    sessionStorage.setItem('utilisateurId', String(profil.id));
    sessionStorage.setItem('utilisateurPrenom', profil.prenom);
    sessionStorage.setItem('utilisateurNom', profil.nom);
    sessionStorage.setItem('utilisateurEmail', profil.email);
    sessionStorage.setItem('utilisateurTelephone', profil.telephone ?? '');
  }

  private lireProfil(): ProfilUtilisateur | null {
    const id = Number(sessionStorage.getItem('utilisateurId'));
    const prenom = sessionStorage.getItem('utilisateurPrenom');
    const nom = sessionStorage.getItem('utilisateurNom');
    const email = sessionStorage.getItem('utilisateurEmail');
    const role = sessionStorage.getItem('role');
    if (
      !sessionStorage.getItem('token') ||
      !Number.isSafeInteger(id) ||
      id < 0 ||
      !prenom ||
      !nom ||
      !email ||
      !role
    ) {
      return null;
    }
    return {
      id,
      prenom,
      nom,
      email,
      telephone: sessionStorage.getItem('utilisateurTelephone') || null,
      role,
    };
  }
}