import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Medicine } from '../medicine/core/models';
import { Medicament } from '../modeles';

@Injectable({ providedIn: 'root' })
export class MedicamentService {
  private readonly donnees = signal<Medicament[]>([]);

  readonly erreur = signal(false);

  constructor() {
    inject(HttpClient).get<Medicine[]>(`${environment.apiUrl}/api/medicines`).subscribe({
      next: (l) => this.donnees.set(l.map(versMedicament)),
      error: () => this.erreur.set(true),
    });
  }

  get liste(): Medicament[] {
    return this.donnees();
  }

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

function versMedicament(m: Medicine): Medicament {
  const forme = simplifier(m.form);
  const flacon = /sirop|solution|aerosol|spray|flacon/.test(forme);
  const dessin = /aerosol|spray/.test(forme) ? 'spray' : flacon ? 'flacon' : /comprime/.test(forme) ? 'plaquette' : 'gelule';
  return { id: m.id, nom: m.name, forme: m.form, dosage: m.dosage, unite: flacon ? 'flacon' : 'boîte',
    surOrdonnance: m.prescriptionRequired, dessin, image: m.imageUrl };
}
