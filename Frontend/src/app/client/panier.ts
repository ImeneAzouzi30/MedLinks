import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { versConnexion } from '../garde-connexion';
import { ChoixOrdonnance } from './choix-ordonnance';
import { Avis } from '../partage/avis';
import { Bandeau } from '../partage/bandeau';
import { Dessin } from '../partage/dessin';
import { Icone } from '../partage/icone';
import { charger, messageErreur } from '../services/chargement';
import { horaires } from '../services/formats';
import { MedicamentService } from '../services/medicament.service';
import { OrdonnanceService } from '../services/ordonnance.service';
import { PanierService, QUANTITE_MAX } from '../services/panier.service';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

/** Médicaments choisis dans une pharmacie, à réserver ensemble. */
@Component({
  selector: 'app-panier',
  imports: [Avis, Bandeau, ChoixOrdonnance, Dessin, Icone, RouterLink],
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
                    @if (m.surOrdonnance && l.ordonnanceId) {
                      <div class="jointe"><app-icone nom="document" /><span>{{ nomOrdonnance(l.ordonnanceId) }}</span><button class="lien" type="button" (click)="changerOrdonnance(l.medicamentId)" [attr.aria-label]="'Changer l’ordonnance de ' + nom">Changer</button></div>
                    }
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
            @if (nomsSansOrdonnance(); as noms) {<app-choix-ordonnance [noms]="noms" [manque]="ordonnanceManque()" (ordonnanceChange)="joindre($event)" />}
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
    .jointe { display: flex; flex-wrap: wrap; align-items: center; gap: 0 8px; }
    .jointe span { min-width: 0; overflow-wrap: anywhere; }
    select { min-height: 44px; padding: 0 12px; border: 1.5px solid var(--contour); border-radius: 18px; background: #fff; box-shadow: var(--creux); font: inherit; color: var(--texte); }
    .liste > .rangee { margin-top: 18px; }
    .resume p { margin: 10px 0; line-height: 1.55; }
    .resume .btn { margin-top: 10px; }
    @media (max-width: 600px) { .liste, .resume { flex-basis: 100%; } }
  `,
})
export class Panier {
  private readonly pharmacies = inject(PharmacieService);
  private readonly reservations = inject(ReservationService);
  private readonly ordonnances = inject(OrdonnanceService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly panier = inject(PanierService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly horaires = horaires;
  protected readonly quantites = Array.from({ length: QUANTITE_MAX }, (_, i) => i + 1);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  protected readonly ordonnanceManque = signal(false);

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

  /** Médicaments sur ordonnance ajoutés sans en joindre une : c'est la seule fois où le panier la demande. */
  private readonly sansOrdonnance = computed(() =>
    (this.panier.contenu()?.lignes ?? [])
      .filter((l) => !l.ordonnanceId && this.medicaments.get(l.medicamentId).surOrdonnance)
      .map((l) => l.medicamentId));
  protected readonly nomsSansOrdonnance = computed(() => this.sansOrdonnance().map((id) => this.medicaments.libelle(id)).join(' et '));
  private readonly deposees = charger(() => (this.auth.profil() ? this.ordonnances.mesOrdonnances(0, 200) : undefined));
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

  protected nomOrdonnance(id: string): string {
    const o = this.deposees.donnees()?.content.find((x) => x.id === id);
    return o ? `Dr ${o.doctorName}, ${new Date(o.issueDate + 'T00:00').toLocaleDateString('fr-FR')}` : 'Ordonnance jointe';
  }

  protected joindre(id: string | undefined): void {
    this.panier.joindre(this.sansOrdonnance(), id);
    this.ordonnanceManque.set(false);
    this.erreur.set('');
    // elle vient peut-être d'être déposée
    this.deposees.relancer();
  }

  protected changerOrdonnance(medicamentId: number): void {
    this.panier.joindre([medicamentId]);
    this.erreur.set('');
  }

  protected reserver(): void {
    const c = this.panier.contenu();
    if (!c || this.envoi()) return;
    // le panier reste dans le navigateur
    if (!this.auth.estConnecte()) {
      this.router.navigateByUrl(versConnexion(this.router, '/panier'));
      return;
    }
    this.erreur.set('');
    if (this.sansOrdonnance().length) {
      this.ordonnanceManque.set(true);
      this.erreur.set(`Joignez votre ordonnance pour réserver ${this.nomsSansOrdonnance()}.`);
      return;
    }
    this.envoi.set(true);
    this.reservations.creer(c.pharmacieId, c.lignes).subscribe({
      next: () => {
        this.panier.vider();
        this.router.navigate(['/reservations']);
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        // supprimée entre-temps, ou panier commencé avec un autre compte : il faut en choisir une autre
        if (e instanceof HttpErrorResponse && e.status === 404 && messageErreur(e).startsWith('Ordonnance')) {
          this.panier.joindre(c.lignes.map((l) => l.medicamentId));
        }
        this.erreur.set(this.medicaments.nommer(messageErreur(e)));
        this.stocks.relancer();
      },
    });
  }
}
