import { Jour, Lieu, Reservation, Stock } from '../modeles';
import { Position } from './adresse.service';

export const JOURS: Record<Jour, string> = {
  MONDAY: 'lundi', TUESDAY: 'mardi', WEDNESDAY: 'mercredi', THURSDAY: 'jeudi', FRIDAY: 'vendredi', SATURDAY: 'samedi', SUNDAY: 'dimanche',
};

export function heure(date: string): string {
  return new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/** « aujourd’hui à 20:00 », « demain à 20:00 » ou « le 4 janvier à 20:00 » */
export function jourHeure(date: string): string {
  const jour = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const d = new Date(date);
  const ecart = Math.round((jour(d) - jour(new Date())) / 86_400_000);
  const nom = ecart === 0 ? 'aujourd’hui' : ecart === 1 ? 'demain' : ecart === -1 ? 'hier'
    : `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
  return `${nom} à ${heure(date)}`;
}

/** Pourquoi, ou quand, une réservation s'est terminée. */
export function finReservation(r: Reservation): string {
  if (r.statut === 'ANNULEE') return r.motifRefus ? `Annulée : ${r.motifRefus}` : 'Annulée par le client';
  if (r.motifRefus) return r.motifRefus;
  if (r.dateRetrait) return `Remise ${jourHeure(r.dateRetrait)}`;
  if (r.statut === 'EXPIREE') return r.dateLimiteRetrait ? 'Non retirée à temps' : 'Pas de réponse à temps';
  return '';
}

/** Part du délai de réponse encore disponible, de 0 à 100. */
export function tempsRestant(r: Reservation): number {
  const fin = new Date(r.dateExpiration).getTime();
  const duree = fin - new Date(r.dateCreation).getTime();
  return Math.round(Math.min(100, Math.max(0, ((fin - Date.now()) / duree) * 100)));
}

/** Niveau de la jauge : pleine à cinq fois le seuil critique. */
export function niveauStock(s: Stock): number {
  return s.quantite === 0 ? 0 : Math.min(100, Math.round((s.quantite / Math.max(1, s.seuilCritique * 5)) * 100));
}

export function etatStock(s: Stock): 'RUPTURE' | 'FAIBLE' | 'EN_STOCK' {
  return s.quantite === 0 ? 'RUPTURE' : s.enAlerte ? 'FAIBLE' : 'EN_STOCK';
}

/** « 08:00 à 20:00, fermée le dimanche » */
export function horaires(p: Lieu): string {
  const [debut, fin] = [p.heureOuverture.slice(0, 5), p.heureFermeture.slice(0, 5)];
  return (debut === fin ? '24 h sur 24' : `${debut} à ${fin}`) + (p.jourRepos ? `, fermée le ${JOURS[p.jourRepos]}` : '');
}

/** Distance à vol d'oiseau, en kilomètres. */
export function distance(a: Position, b: Position): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

/** « 350 m » ou « 1,2 km » */
export function texteDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 100) * 10} m` : `${km.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km`;
}

export function badgeLieu(p: Lieu): 'GARDE' | 'NUIT' | 'JOUR' {
  return p.gardeActive ? 'GARDE' : p.typePharmacie;
}

export function positionSurCarte(p: Lieu): string {
  return `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`;
}

export function chercherAdresse(p: Lieu): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.nom}, ${p.adresse}, ${p.ville}, Tunisie`)}`;
}

export function itineraire(p: Lieu): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`;
}

const ROLES: Record<string, string> = {
  ADMIN: 'Administrateur', PHARMACIEN: 'Pharmacien', PATIENT: 'Patient', FOURNISSEUR: 'Fournisseur', RESPONSABLE_PHARMACIE: 'Responsable pharmacie',
};
export const nomRole = (role: string): string => ROLES[role] ?? role;
