import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export type StatutOffre = 'ACTIVE' | 'EPUISEE' | 'RETIREE' | 'EXPIREE';

export interface Offre {
  id: number;
  fournisseurNom: string;
  medicamentNom: string;
  quantiteDisponible: number;
  prixUnitaire: number;
  dateExpiration: string;
  statut: StatutOffre;
}

export interface ReservationOffre {
  id: number;
  medicamentNom: string;
  fournisseurNom: string;
  prixUnitaire: number;
  quantite: number;
  annulee: boolean;
  refusee: boolean;
  dateCreation: string;
}

export type OffreModification = Pick<Offre, 'quantiteDisponible' | 'prixUnitaire' | 'dateExpiration'>;
export type OffreSaisie = OffreModification & { medicamentNom: string };

export type Critere = 'medicament' | 'fournisseur' | 'type' | 'gouvernorat';

@Injectable({ providedIn: 'root' })
export class OffreService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/approvisionnement-service/api/offres`;

  // ---------- fournisseur connecté ----------

  medicaments() {
    return this.http.get<{ nom: string }[]>(`${this.url}/medicaments`);
  }

  mesOffres() {
    return this.http.get<Offre[]>(`${this.url}/mes-offres`);
  }

  creer(o: OffreSaisie) {
    return this.http.post<Offre>(this.url, o);
  }

  modifier(id: number, o: OffreModification) {
    return this.http.put<Offre>(`${this.url}/${id}`, o);
  }

  changerStatut(id: number, statut: StatutOffre) {
    return this.http.patch<Offre>(`${this.url}/${id}/status`, { statut });
  }

  supprimer(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  // ---------- réservation : service réservation ----------

  private readonly reservations = `${environment.apiUrl}/api/reservations/offres`;

  reserver(offreId: number, quantite: number) {
    return this.http.post<ReservationOffre>(this.reservations, { offreId, quantite });
  }

  mesReservations() {
    return this.http.get<ReservationOffre[]>(`${this.reservations}/miennes`);
  }

  annuler(id: number) {
    return this.http.delete<void>(`${this.reservations}/${id}`);
  }

  // ---------- consultation : une adresse par recherche ----------

  disponibles() {
    return this.http.get<Offre[]>(this.url);
  }

  rechercher(critere: Critere, valeur: string) {
    const nomParametre = critere === 'medicament' || critere === 'fournisseur' ? 'nom' : critere;
    return this.http.get<Offre[]>(`${this.url}/search/${critere}`, { params: { [nomParametre]: valeur } });
  }
}