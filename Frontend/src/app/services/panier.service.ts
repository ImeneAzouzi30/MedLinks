import { computed, effect, Injectable, signal } from '@angular/core';

/** Même limite que `reservation.quantite-max` dans reservation_service. */
export const QUANTITE_MAX = 5;
export const LIGNES_MAX = 10;
const CLE = 'medlinks-panier';

export interface LignePanier {
  medicamentId: number;
  quantite: number;
}

/** Un panier appartient à une seule pharmacie. */
export interface ContenuPanier {
  pharmacieId: number;
  pharmacieNom: string;
  lignes: LignePanier[];
}

/** Panier du client, gardé dans le navigateur jusqu'à la réservation. */
@Injectable({ providedIn: 'root' })
export class PanierService {
  readonly contenu = signal<ContenuPanier | undefined>(lire());
  readonly nombre = computed(() => this.contenu()?.lignes.length ?? 0);

  constructor() {
    effect(() => {
      const c = this.contenu();
      try {
        if (c) localStorage.setItem(CLE, JSON.stringify(c));
        else localStorage.removeItem(CLE);
      } catch {
        // stockage refusé par le navigateur : le panier dure le temps de la visite
      }
    });
  }

  quantite(pharmacieId: number, medicamentId: number): number {
    const c = this.contenu();
    return (c?.pharmacieId === pharmacieId && c.lignes.find((l) => l.medicamentId === medicamentId)?.quantite) || 0;
  }

  /** Ajoute un médicament ou change sa quantité. Le panier d'une autre pharmacie est remplacé : demander avant. */
  mettre(pharmacieId: number, pharmacieNom: string, medicamentId: number, quantite: number): void {
    this.contenu.update((c) => {
      const lignes = c?.pharmacieId === pharmacieId ? c.lignes : [];
      const ligne = { medicamentId, quantite };
      return {
        pharmacieId, pharmacieNom,
        lignes: lignes.some((l) => l.medicamentId === medicamentId)
          ? lignes.map((l) => (l.medicamentId === medicamentId ? ligne : l))
          : [...lignes, ligne],
      };
    });
  }

  retirer(medicamentId: number): void {
    this.contenu.update((c) => {
      const lignes = c?.lignes.filter((l) => l.medicamentId !== medicamentId) ?? [];
      return c && lignes.length ? { ...c, lignes } : undefined;
    });
  }

  vider(): void {
    this.contenu.set(undefined);
  }
}

function lire(): ContenuPanier | undefined {
  try {
    const c = JSON.parse(localStorage.getItem(CLE) ?? 'null') as ContenuPanier | null;
    const entier = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
    const valide = c && entier(c.pharmacieId) && typeof c.pharmacieNom === 'string' && Array.isArray(c.lignes) && c.lignes.length
      && c.lignes.every((l) => entier(l?.medicamentId) && entier(l.quantite) && l.quantite <= QUANTITE_MAX);
    return valide ? c : undefined;
  } catch {
    return undefined;
  }
}
