import { inject, Injectable } from '@angular/core';
import { charger } from '../services/chargement';
import { FournisseurService } from './fournisseur.service';

/**
 * Fiche du fournisseur connecté (GET /me), relue toutes les 10 secondes
 * pour voir arriver la décision de l'administrateur.
 */
@Injectable()
export class FournisseurCourant {
  private readonly service = inject(FournisseurService);
  /** `undefined` : lecture en cours ; `null` : profil pas encore créé. */
  readonly fiche = charger(() => this.service.monProfil(), 10_000);
}