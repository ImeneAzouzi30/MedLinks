import { Reservation, StatutReservation } from '../modeles';

/** Médicaments d'un même panier qui en sont au même point : une ligne à l'écran, un seul code. */
export interface Groupe {
  cle: string;
  code: string;
  statut: StatutReservation;
  pharmacieId: number;
  /** Dates et motif sont les mêmes pour toutes les lignes. */
  premiere: Reservation;
  lignes: Reservation[];
}

/** Garde l'ordre de la liste reçue. */
export function regrouper(liste: Reservation[]): Groupe[] {
  const groupes = new Map<string, Groupe>();
  for (const r of liste) {
    const cle = [r.panier, r.statut, r.motifRefus ?? ''].join('|');
    const g = groupes.get(cle);
    if (g) g.lignes.push(r);
    else groupes.set(cle, { cle, code: r.panier, statut: r.statut, pharmacieId: r.pharmacieId, premiere: r, lignes: [r] });
  }
  return [...groupes.values()];
}
