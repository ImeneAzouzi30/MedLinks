import { computed, inject, Injectable, signal } from '@angular/core';
import { AuthService } from '../auth.service';
import { Fournisseur } from './fournisseur.service';

/** Notification « compte validé », gardée dans le navigateur jusqu'à sa lecture. */
@Injectable({ providedIn: 'root' })
export class AnnonceValidation {
  private readonly auth = inject(AuthService);
  private readonly pour = signal<number | undefined>(undefined);
  readonly visible = computed(() => this.auth.profil() !== null && this.pour() === this.auth.profil()?.id);

  examiner(fiche: Fournisseur): void {
    const id = this.auth.profil()?.id;
    if (fiche.statut !== 'VALIDE') {
      localStorage.setItem(cle(id), fiche.statut);
    } else if (localStorage.getItem(cle(id)) !== null) {
      this.pour.set(id);
    }
  }

  lire(): void {
    localStorage.removeItem(cle(this.auth.profil()?.id));
    this.pour.set(undefined);
  }
}

const cle = (id: number | undefined) => `attente-fournisseur-${id}`;