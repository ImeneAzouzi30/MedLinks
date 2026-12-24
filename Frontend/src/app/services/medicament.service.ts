import { Injectable } from '@angular/core';
import { Medicament } from '../modeles';

// Liste fictive en attendant Medicine_service. Seul ce fichier sera à remplacer par GET /api/medicines.
const MEDICAMENTS: Medicament[] = [
  { id: 1, nom: 'Paracétamol', forme: 'Comprimé', dosage: '500 mg', unite: 'boîte', surOrdonnance: false, dessin: 'plaquette' },
  { id: 2, nom: 'Amoxicilline', forme: 'Gélule', dosage: '500 mg', unite: 'boîte', surOrdonnance: true, dessin: 'gelule' },
  { id: 3, nom: 'Ibuprofène', forme: 'Sirop', dosage: '20 mg/ml', unite: 'flacon', surOrdonnance: false, dessin: 'flacon' },
  { id: 4, nom: 'Salbutamol', forme: 'Aérosol', dosage: '100 µg', unite: 'flacon', surOrdonnance: true, dessin: 'spray' },
  { id: 5, nom: 'Oméprazole', forme: 'Gélule', dosage: '20 mg', unite: 'boîte', surOrdonnance: false, dessin: 'gelule' },
];

@Injectable({ providedIn: 'root' })
export class MedicamentService {
  readonly liste = MEDICAMENTS;

  get(id: number): Medicament {
    return (
      this.liste.find((m) => m.id === id) ?? {
        id, nom: `Médicament n° ${id}`, forme: '', dosage: '', unite: 'boîte', surOrdonnance: false, dessin: 'gelule',
      }
    );
  }

  libelle(id: number): string {
    const m = this.get(id);
    return `${m.nom} ${m.dosage}`.trim();
  }

  /** Remplace « médicament n° 3 », écrit par les services, par son nom. */
  nommer(texte: string): string {
    return texte.replace(/le médicament n° (\d+)/g, (_, id) => this.libelle(Number(id)));
  }

  /** « 1 boîte », « 3 flacons » */
  quantite(id: number, n: number): string {
    return `${n} ${this.get(id).unite}${n > 1 ? 's' : ''}`;
  }

  /** Recherche sans tenir compte des accents ni des majuscules. */
  chercher(texte: string): Medicament[] {
    const t = simplifier(texte);
    if (!t) return [];
    const exact = this.liste.filter((m) => simplifier(this.libelle(m.id)) === t);
    return exact.length ? exact : this.liste.filter((m) => simplifier(this.libelle(m.id)).includes(t));
  }
}

/** Sans accents ni majuscules, pour comparer. */
export function simplifier(texte: string): string {
  return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}
