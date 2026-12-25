import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { MedicineService } from '../medicine/core/medicine.service';
import { Medicine } from '../medicine/core/models';
import { Medicament } from '../modeles';

@Injectable({ providedIn: 'root' })
export class MedicamentService {
  private readonly api = inject(MedicineService);
  private readonly tous = signal<Medicament[]>([]);
  private readonly arretes = signal(new Set<number>());

  readonly erreur = signal(false);
  /** Le catalogue a répondu, ou échoué. */
  readonly pret = signal(false);
  private readonly actifs = computed(() => this.tous().filter((m) => !this.arretes().has(m.id)));

  constructor() {
    effect((nettoyer) => {
      this.api.version();
      const lecture = this.api.findAll().subscribe({
        next: (l) => {
          this.tous.set(l.map(versMedicament));
          this.arretes.set(new Set(l.filter((m) => m.status === 'DISCONTINUED').map((m) => m.id)));
          this.erreur.set(false);
          this.pret.set(true);
        },
        error: () => {
          this.erreur.set(true);
          this.pret.set(true);
        },
      });
      nettoyer(() => lecture.unsubscribe());
    });
  }

  /** Médicaments à proposer ; les arrêtés gardent leur nom dans les anciennes réservations. */
  get liste(): Medicament[] {
    return this.actifs();
  }

  get(id: number): Medicament {
    return (
      this.tous().find((m) => m.id === id) ?? {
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

  /** Recherche par nom, dosage ou principe actif, sans tenir compte des accents ni des majuscules. */
  chercher(texte: string): Medicament[] {
    const t = simplifier(texte);
    if (!t) return [];
    const exact = this.liste.filter((m) => simplifier(this.libelle(m.id)) === t);
    return exact.length ? exact : this.liste.filter((m) => correspond(`${m.nom} ${m.dosage} ${m.principeActif ?? ''}`, t));
  }
}

/** Sans accents ni majuscules, pour comparer. */
export function simplifier(texte: string): string {
  return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Chaque mot cherché est présent, dans n'importe quel ordre ; « 1000mg » trouve « 1000 mg ». */
export function correspond(texte: string, recherche: string): boolean {
  const t = simplifier(texte);
  const colle = t.replace(/ /g, '');
  return simplifier(recherche).split(' ').every((mot) => t.includes(mot) || colle.includes(mot));
}

function versMedicament(m: Medicine): Medicament {
  const forme = simplifier(m.form);
  const flacon = /sirop|solution|suspension|aerosol|spray|flacon/.test(forme);
  const dessin = /aerosol|spray|inhalateur/.test(forme) ? 'spray' : flacon ? 'flacon' : /comprime/.test(forme) ? 'plaquette' : 'gelule';
  return { id: m.id, nom: m.name, principeActif: m.activeIngredient, categorie: m.category, forme: m.form, dosage: m.dosage, unite: flacon ? 'flacon' : 'boîte',
    surOrdonnance: m.prescriptionRequired, dessin, image: m.imageUrl };
}
