/** Numéro tunisien à 8 chiffres ; même règle que Pharmacy_service. */
export const TELEPHONE = /^(\+216 ?)?\d{2} ?\d{3} ?\d{3}$/;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function entierPositif(n: number | null, minimum = 0): boolean {
  return Number.isInteger(n) && n! >= minimum;
}

/** Place le curseur dans le premier champ à corriger, une fois les messages affichés. */
export function allerALaFaute(zone: HTMLElement): void {
  setTimeout(() => zone.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
