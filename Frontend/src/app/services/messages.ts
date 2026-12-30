import { AlerteStock, DecisionPharmacie, Message, NotificationReservation } from '../modeles';
import { MedicamentService } from './medicament.service';

const PRODUIT = (n: NotificationReservation, m: MedicamentService) =>
  n.nombre > 1
    ? `${m.libelle(n.medicamentId)} et ${n.nombre - 1} autre${n.nombre > 2 ? 's' : ''} médicament${n.nombre > 2 ? 's' : ''}`
    : `${m.libelle(n.medicamentId)}, ${m.quantite(n.medicamentId, n.quantite)}`;

export function messageDecision(n: DecisionPharmacie): Message {
  if (n.type === 'RETRAIT') {
    return {
      cle: `decision-${n.id}`, id: n.id, origine: 'decision', date: n.date, lue: n.lue, ton: 'alerte',
      titre: 'Médicament plus disponible en Tunisie', texte: n.message,
      lien: '/pharmacien/stock', action: 'Voir mon stock',
    };
  }
  const rejet = n.type === 'REJET';
  return {
    cle: `decision-${n.id}`, id: n.id, origine: 'decision', date: n.date, lue: n.lue, ton: rejet ? 'alerte' : 'succes',
    titre: rejet ? 'Votre pharmacie a été rejetée' : 'Votre pharmacie est validée',
    texte: rejet ? `Motif : ${n.message}` : n.message,
    lien: '/pharmacien/fiche', action: rejet ? 'Corriger ma fiche' : 'Voir ma pharmacie',
  };
}

export function messagePharmacie(n: NotificationReservation, m: MedicamentService): Message {
  const [ton, titre, suite] = ({
    NOUVELLE: ['info', 'Nouvelle réservation', 'Vérifiez le stock, puis confirmez ou refusez.'],
    ANNULEE: ['info', 'Réservation annulée par le client', 'Si des boîtes étaient mises de côté, elles reviennent en stock.'],
    EXPIREE: ['alerte', 'Réservation expirée sans réponse', 'Les boîtes reviennent en stock.'],
    NON_RETIREE: ['info', 'Réservation non retirée', 'Le client n’est pas venu. Les boîtes reviennent en stock.'],
    CONFIRMEE: ['succes', 'Réservation confirmée', ''],
    REFUSEE: ['info', 'Réservation refusée', ''],
  } as const)[n.type];
  return {
    ...base(n), ton, titre, texte: `${PRODUIT(n, m)}, code ${n.codeReservation}. ${suite}`,
    lien: '/pharmacien/reservations', action: 'Voir les réservations',
  };
}

export function messageClient(n: NotificationReservation, m: MedicamentService): Message {
  const [ton, titre, suite] = ({
    NOUVELLE: ['info', 'Réservation envoyée', ''],
    CONFIRMEE: ['succes', 'Réservation confirmée', `Présentez le code ${n.codeReservation} au comptoir avant la date limite.`],
    REFUSEE: ['alerte', 'Réservation refusée', `Motif : ${n.motif ?? 'non précisé'}`],
    EXPIREE: ['alerte', 'Réservation expirée', 'La pharmacie n’a pas répondu à temps.'],
    NON_RETIREE: ['alerte', 'Réservation non retirée', 'La date limite est passée, les boîtes ne sont plus mises de côté.'],
    ANNULEE: ['alerte', 'Réservation annulée', `Motif : ${n.motif ?? 'non précisé'}`],
  } as const)[n.type];
  return { ...base(n), ton, titre, texte: `${PRODUIT(n, m)}. ${suite}`, lien: '/reservations', action: 'Voir mes réservations' };
}

export function messageRetour(a: AlerteStock, m: MedicamentService): Message {
  const nom = m.libelle(a.medicamentId);
  return {
    cle: `alerte-${a.id}`, id: a.id, origine: 'alerte', date: a.dateDisponible!, lue: a.lue, ton: 'succes',
    titre: `${nom} de retour en stock`, texte: `Disponible à : ${a.pharmacieNom}. Réservez vite, le stock peut baisser.`,
    lien: '/recherche', parametres: { q: nom }, action: 'Voir les pharmacies',
  };
}

function base(n: NotificationReservation) {
  return { cle: `reservation-${n.id}`, id: n.id, origine: 'reservation' as const, date: n.date, lue: n.lue };
}
