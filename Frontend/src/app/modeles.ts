export type TypePharmacie = 'JOUR' | 'NUIT';
export type Jour = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
export type StatutPharmacie = 'EN_ATTENTE' | 'VALIDEE' | 'REJETEE';
export type StatutReservation = 'EN_ATTENTE' | 'CONFIRMEE' | 'REFUSEE' | 'ANNULEE' | 'EXPIREE' | 'RETIREE';

/** Ce qu'un client voit d'une pharmacie. */
export interface Lieu {
  id: number;
  nom: string;
  adresse: string;
  ville: string;
  telephone: string | null;
  latitude: number;
  longitude: number;
  typePharmacie: TypePharmacie;
  gardeActive: boolean;
  libelle: string;
  /** « 08:00:00 » */
  heureOuverture: string;
  heureFermeture: string;
  jourRepos: Jour | null;
  ouverte: boolean;
}

export interface Pharmacie extends Lieu {
  gardeExpireLe: string | null;
  statut: StatutPharmacie;
  motifRejet: string | null;
  /** Acceptée une première fois, même si une modification est en cours de vérification. */
  dejaValidee: boolean;
  proprietaireId: number;
  actif: boolean;
}

/** Coordonnées visibles par le pharmacien et l'administrateur seulement. */
export interface Pharmacien {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  numeroOrdre: string;
}

export interface Dossier {
  pharmacie: Pharmacie;
  pharmacien: Pharmacien | null;
  dateDemande: string | null;
  dateDecision: string | null;
}

/** Décision de l'administrateur annoncée au pharmacien. */
export interface DecisionPharmacie {
  id: number;
  type: 'VALIDATION' | 'REJET' | 'RETRAIT';
  message: string;
  date: string;
  lue: boolean;
}

/** Chiffres de l'administrateur ; un panier compte pour une réservation. */
export interface StatistiquesReservations {
  total: number;
  parStatut: { statut: StatutReservation; nombre: number }[];
  plusDemandes: { medicamentId: number; reservations: number; boites: number }[];
}

/** Suivi d'une réservation, pour le client ou la pharmacie. */
export interface NotificationReservation {
  id: number;
  type: 'NOUVELLE' | 'CONFIRMEE' | 'REFUSEE' | 'ANNULEE' | 'EXPIREE' | 'NON_RETIREE';
  codeReservation: string;
  medicamentId: number;
  quantite: number;
  /** Médicaments concernés ; medicamentId est le premier. */
  nombre: number;
  motif: string | null;
  date: string;
  lue: boolean;
}

/** Notification prête à afficher, quelle que soit son origine. */
export interface Message {
  cle: string;
  id: number;
  origine: 'decision' | 'reservation' | 'alerte' | 'offre';
  ton: 'succes' | 'alerte' | 'info';
  titre: string;
  texte: string;
  date: string;
  lue: boolean;
  lien: string;
  parametres?: Record<string, string>;
  action: string;
}

/** Médicament attendu par un client ; de retour en stock quand dateDisponible est rempli. */
export interface AlerteStock {
  id: number;
  medicamentId: number;
  dateCreation: string;
  dateDisponible: string | null;
  pharmacieNom: string | null;
  lue: boolean;
}

/** Clients qui attendent le retour d'un médicament. */
export interface DemandeStock {
  medicamentId: number;
  clients: number;
}

export type TypePiece = 'AUTORISATION' | 'DIPLOME';

export interface Piece {
  id: number;
  type: TypePiece;
  nom: string;
  format: string;
  taille: number;
  dateDepot: string;
}

export interface PharmacieRequest {
  nom: string;
  adresse: string;
  ville: string;
  telephone: string;
  latitude: number;
  longitude: number;
  typePharmacie: TypePharmacie;
  proprietaireId: number;
  pharmacien: Pharmacien;
  jourRepos: Jour | null;
}

export interface Stock {
  id: number;
  pharmacieId: number;
  medicamentId: number;
  quantite: number;
  /** Mises de côté pour des clients, en plus de `quantite`. */
  reservees: number;
  seuilCritique: number;
  enAlerte: boolean;
  dateMiseAJour: string;
}

export interface Reservation {
  id: number;
  code: string;
  /** Code présenté par le client, commun aux médicaments réservés ensemble. */
  panier: string;
  userId: number;
  /** Absent des réservations faites avant l'ajout du nom. */
  nomClient?: string | null;
  pharmacieId: number;
  medicamentId: number;
  quantite: number;
  /** Absente si le médicament n'en demande pas, ou pour une ancienne réservation. */
  ordonnanceId?: string | null;
  statut: StatutReservation;
  /** Boîtes mises de côté, une fois la réservation confirmée. */
  stockBloque: boolean;
  /** Le pharmacien a confirmé, la mise de côté du stock n'est pas terminée. */
  confirmationEnCours: boolean;
  motifRefus: string | null;
  dateCreation: string;
  /** Réponse attendue de la pharmacie ; la demande n'expire pas. */
  dateExpiration: string;
  /** Remplie à la confirmation. */
  dateLimiteRetrait: string | null;
  dateRetrait: string | null;
  /** Supprimée de la liste du client ; la pharmacie la garde. */
  masquee: boolean;
}

export type NomForme = 'gelule' | 'rond' | 'oblong' | 'plaquette' | 'flacon' | 'spray';

export interface Medicament {
  id: number;
  nom: string;
  principeActif?: string;
  categorie?: string | null;
  forme: string;
  dosage: string;
  image?: string | null;
  unite: 'boîte' | 'flacon';
  surOrdonnance: boolean;
  dessin: NomForme;
}

/** Compte pharmacien, tel que l'administrateur le choisit pour une pharmacie. */
export interface ComptePharmacien {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string | null;
  /** N'a pas encore de pharmacie. */
  libre: boolean;
}