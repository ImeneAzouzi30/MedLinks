export type MedicineStatus = 'ACTIVE' | 'DISCONTINUED';

/** Miroir de MedicineRequest (backend). */
export interface MedicineRequest {
  name: string;
  nationalId: string | null;
  activeIngredient: string;
  dosage: string;
  form: string;
  laboratory: string | null;
  category: string | null;
  prescriptionRequired: boolean;
  description: string | null;
  status: MedicineStatus;
  imageUrl?: string | null;
}

export interface Medicine extends MedicineRequest {
  id: number;
}

export interface Alternative {
  id: number;
  medicineId: number;
  alternativeId: number;
  alternativeName: string;
  alternativeDosage: string;
  alternativeForm: string;
  reason: string | null;
}

export interface RechercheUrgente {
  message: string;
  substitut: boolean;
  medicament: string | null;
  ordonnanceRequise: boolean;
  pharmacie: { id: number; nom: string; adresse: string; ville: string; telephone: string | null; distanceKm: number | null; deGarde: boolean } | null;
}
