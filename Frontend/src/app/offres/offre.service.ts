import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { TypeFournisseur } from '../fournisseur/fournisseur.service';

export type StatutOffre = 'ACTIVE' | 'EPUISEE' | 'RETIREE' | 'EXPIREE';

export interface Offre {
  id: number;
  fournisseurNom: string;
  typeFournisseur: TypeFournisseur;
  medicamentNom: string;
  quantiteDisponible: number;
  prixUnitaire: number;
  dateExpiration: string;
  statut: StatutOffre;
}

export interface ReservationOffre {
  id: number;
  offreId: number;
  medicamentNom: string;
  fournisseurNom: string;
  prixUnitaire: number;
  quantite: number;
  annulee: boolean;
  refusee: boolean;
  dateCreation: string;
}

/** Réservation d'une offre, vue par son fournisseur. */
export interface ReservationRecue {
  id: number;
  offreId: number;
  /** Absent des réservations faites avant l'enregistrement du nom. */
  nomClient: string | null;
  medicamentNom: string;
  quantite: number;
  prixUnitaire: number;
  annulee: boolean;
  refusee: boolean;
  dateCreation: string;
}

export type ReservationOffreAdmin = Pick<
  ReservationOffre,
  'id' | 'offreId' | 'medicamentNom' | 'fournisseurNom' | 'prixUnitaire' | 'quantite' | 'annulee' | 'refusee' | 'dateCreation'
>;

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

  private readonly reservations = `${environment.apiUrl}/reservation-service/api/reservations/offres`;

  reserver(offreId: number, quantite: number) {
    return this.http.post<ReservationOffre>(this.reservations, { offreId, quantite });
  }

  mesReservations() {
    return this.http.get<ReservationOffre[]>(`${this.reservations}/miennes`);
  }

  /** Le serveur ne renvoie que les réservations du fournisseur connecté. */
  reservationsRecues() {
    return this.http.get<ReservationRecue[]>(`${this.reservations}/recues`);
  }

  reservationsPourAdministrateur() {
    return this.http.get<ReservationOffreAdmin[]>(`${this.reservations}/admin`);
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