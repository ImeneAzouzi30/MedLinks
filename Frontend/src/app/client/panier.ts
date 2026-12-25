import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { versConnexion } from '../garde-connexion';
import { Avis } from '../partage/avis';
import { Bandeau } from '../partage/bandeau';
import { Dessin } from '../partage/dessin';
import { Icone } from '../partage/icone';
import { charger, messageErreur } from '../services/chargement';
import { horaires } from '../services/formats';
import { MedicamentService } from '../services/medicament.service';
import { PanierService, QUANTITE_MAX } from '../services/panier.service';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

/** Médicaments choisis dans une pharmacie, à réserver ensemble. */
@Component({
  selector: 'app-panier',
  imports: [Avis, Bandeau, Dessin, Icone, RouterLink],
  template: `
    <app-bandeau titre="Mon panier" [sousTitre]="panier.contenu()?.pharmacieNom ?? ''" />
    <div class="cadre page">
      @if (panier.contenu(); as c) {
        <div class="colonnes">
          <section class="liste">
            <ul class="sans-puces">
              @for (l of c.lignes; track l.medicamentId) {
                @let nom = medicaments.libelle(l.medicamentId);
                @let m = medicaments.get(l.medicamentId);
                <li>
                  <a [routerLink]="['/medicaments', l.medicamentId]" tabindex="-1" aria-hidden="true"><app-dessin [forme]="m.dessin" [image]="m.image" /></a>
                  <div class="produit">
                    <strong><a class="fiche" [routerLink]="['/medicaments', l.medicamentId]">{{ nom }}</a></strong>
                    <div class="gris">{{ m.surOrdonnance ? 'Sur ordonnance' : 'Sans ordonnance' }}</div>
                    @if (manque(l.medicamentId, l.quantite); as texte) {<div class="faute" role="status">{{ texte }}</div>}
                  </div>
                  <select [attr.aria-label]="'Quantité de ' + nom" (change)="changer(l.medicamentId, $any($event.target).value)">
                    @for (n of quantites; track n) {<option [value]="n" [selected]="n === l.quantite">{{ medicaments.quantite(l.medicamentId, n) }}</option>}
                  </select>
                  <button class="lien rouge" type="button" (click)="retirer(l.medicamentId)" [attr.aria-label]="'Retirer ' + nom">Retirer</button>
                </li>
              }
            </ul>
            <div class="rangee entre">
              <a class="btn clair" [routerLink]="['/pharmacies', c.pharmacieId]"><app-icone nom="plus" />Ajouter un médicament</a>
              <button class="lien rouge" type="button" (click)="panier.vider()">Vider le panier</button>
            </div>
          </section>
          <section class="bloc resume">
            <h2>{{ c.pharmacieNom }}</h2>
            @if (pharmacie.donnees(); as p) {
              <p>{{ p.adresse }}, {{ p.ville }}<br />{{ horaires(p) }}</p>
              @if (!p.ouverte) {<p><strong>Fermée en ce moment.</strong> Le pharmacien verra votre demande à l’ouverture.</p>}
            }
            <p>Un seul code pour tout le panier. Attendez la confirmation du pharmacien avant de vous déplacer. Vous avez ensuite 3&nbsp;heures d’ouverture pour venir.</p>
            @if (ordonnances(); as noms) {<p class="ordonnance"><strong>Apportez votre ordonnance</strong> pour {{ noms }}.</p>}
            @if (fermee()) {<app-avis titre="Pharmacie indisponible" texte="Elle ne prend plus de réservations. Videz le panier et choisissez une autre pharmacie." />}
            @if (erreur()) {<app-avis titre="Panier non réservé" [texte]="erreur()" />}
            <button class="btn large" type="button" [disabled]="envoi() || fermee() || incomplet()" (click)="reserver()">{{ !auth.profil() ? 'Se connecter pour réserver' : envoi() ? 'Envoi…' : c.lignes.length > 1 ? 'Réserver les ' + c.lignes.length + ' médicaments' : 'Réserver' }}</button>
          </section>
        </div>
      } @else {
        <h2>Votre panier est vide</h2>
        <p class="gris">Choisissez une pharmacie, puis ajoutez les médicaments que vous voulez y retirer.</p>
        <a class="btn" routerLink="/medicaments">Trouver un médicament</a>
      }
    </div>
  `,
  styles: `
    .liste { flex: 3 1 460px; }
    .resume { flex: 2 1 320px; }
    h2 { margin: 0; font-size: 26px; }
    .liste ul { padding: 8px 24px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    li:last-child { border-bottom: 0 !important; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; padding: 16px 0; border-bottom: 1px solid var(--ligne); }
    .produit { flex: 1 1 170px; min-width: 0; }
    .produit strong { font-size: 18px; color: var(--nuit); }
    select { min-height: 44px; padding: 0 12px; border: 1.5px solid var(--contour); border-radius: 18px; background: #fff; box-shadow: var(--creux); font: inherit; color: var(--texte); }
    .liste > .rangee { margin-top: 18px; }
    .resume p { margin: 10px 0; line-height: 1.55; }
    .ordonnance { padding: 12px 16px; border-radius: 22px; background: var(--pate); box-shadow: var(--relief-petit); }
    .resume .btn { margin-top: 10px; }
    @media (max-width: 600px) { .liste, .resume { flex-basis: 100%; } }
  `,
})
export class Panier {
  private readonly pharmacies = inject(PharmacieService);
  private readonly reservations = inject(ReservationService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly panier = inject(PanierService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly horaires = horaires;
  protected readonly quantites = Array.from({ length: QUANTITE_MAX }, (_, i) => i + 1);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  private readonly pharmacieId = computed(() => this.panier.contenu()?.pharmacieId);
  protected readonly pharmacie = charger(() => {
    const id = this.pharmacieId();
    return id ? this.pharmacies.get(id) : undefined;
  });
  protected readonly fermee = computed(() => {
    const p = this.pharmacie.donnees();
    return !!p && (p.statut !== 'VALIDEE' || !p.actif);
  });
  private readonly stocks = charger(() => {
    const id = this.pharmacieId();
    return id ? this.pharmacies.stocks(id) : undefined;
  }, 30_000);

  protected readonly ordonnances = computed(() =>
    (this.panier.contenu()?.lignes ?? [])
      .filter((l) => this.medicaments.get(l.medicamentId).surOrdonnance)
      .map((l) => this.medicaments.libelle(l.medicamentId))
      .join(' et '),
  );
  protected readonly incomplet = computed(() => this.panier.contenu()?.lignes.some((l) => this.manque(l.medicamentId, l.quantite)));

  /** Vide si la quantité est disponible, ou si le stock n'a pas pu être lu : le serveur vérifie de toute façon. */
  protected manque(medicamentId: number, quantite: number): string {
    const stocks = this.stocks.donnees();
    if (!stocks) return '';
    const reste = stocks.find((s) => s.medicamentId === medicamentId)?.quantite ?? 0;
    return reste >= quantite ? '' : reste ? `Il n’en reste que ${reste}. Diminuez la quantité.` : 'En rupture. Retirez-le du panier.';
  }

  protected changer(medicamentId: number, quantite: string): void {
    const c = this.panier.contenu();
    this.erreur.set('');
    if (c) this.panier.mettre(c.pharmacieId, c.pharmacieNom, medicamentId, Number(quantite));
  }

  protected retirer(medicamentId: number): void {
    this.erreur.set('');
    this.panier.retirer(medicamentId);
  }

  protected reserver(): void {
    const c = this.panier.contenu();
    if (!c || this.envoi()) return;
    // le panier reste dans le navigateur
    if (!this.auth.estConnecte()) {
      this.router.navigateByUrl(versConnexion(this.router, '/panier'));
      return;
    }
    this.envoi.set(true);
    this.erreur.set('');
    this.reservations.creer(c.pharmacieId, c.lignes).subscribe({
      next: () => {
        this.panier.vider();
        this.router.navigate(['/reservations']);
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(this.medicaments.nommer(messageErreur(e)));
        this.stocks.relancer();
      },
    });
  }
}
