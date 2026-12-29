import { Medicine } from '../medicine/core/models';

/**
 * L'offre ne contient que le nom du médicament : la photo est lue dans le catalogue.
 * Le nom peut être « nom » ou « nom dosage (forme) » quand plusieurs médicaments se ressemblent.
 */
export function medicamentDe(catalogue: Medicine[], nom: string | null): Medicine | undefined {
  const cherche = nom?.trim().toLowerCase();
  return (
    catalogue.find((m) => `${m.name} ${m.dosage} (${m.form})`.toLowerCase() === cherche) ??
    catalogue.find((m) => m.name.toLowerCase() === cherche)
  );
}