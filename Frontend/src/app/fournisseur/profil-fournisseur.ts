import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OffreService } from '../offres/offre.service';
import { Fenetre } from '../partage/fenetre';
import { charger, messageErreur } from '../services/chargement';
import { FormulaireFournisseur } from './formulaire-fournisseur';
import { FournisseurCourant } from './fournisseur-courant';
import { FournisseurSaisie, FournisseurService } from './fournisseur.service';

/** Fiche du fournisseur : lecture d'abord, modification dans une fenêtre. */
@Component({
  selector: 'app-profil-fournisseur',
  imports: [Fenetre, FormulaireFournisseur, RouterLink],
  template: `
    @if (courant.fiche.donnees(); as p) {
      <div class="page-profil">
        <a class="retour" routerLink="/fournisseur">‹ Mes offres</a>

        <section class="carte">
          <div class="couverture"></div>
          <header class="identite">
            <span class="initiales" aria-hidden="true">{{ initiales() }}</span>
            <div class="nom">
              <h1>{{ p.nom }}</h1>
              <div class="etiquettes">
                <span class="etiquette valide">✓ Profil validé</span>
                <span class="etiquette">{{ p.type === 'LABORATOIRE' ? 'Laboratoire' : 'Fournisseur solidaire' }}</span>
              </div>
            </div>
            <button class="btn" type="button" (click)="ouvrir()">Modifier</button>
          </header>

          @if (message()) {<p class="message" role="status">{{ message() }}</p>}

          <dl class="chiffres">
            <div><dt>Offres publiées</dt><dd>{{ offres.donnees()?.length ?? '–' }}</dd></div>
            <div><dt>Disponibles</dt><dd>{{ disponibles() ?? '–' }}</dd></div>
            <div><dt>Unités en stock</dt><dd>{{ unites() ?? '–' }}</dd></div>
          </dl>

          <h2>Informations</h2>
          <dl class="informations">
            <div><dt>Raison sociale</dt><dd>{{ p.nom }}</dd></div>
            <div><dt>Type</dt><dd>{{ p.type === 'LABORATOIRE' ? 'Laboratoire' : 'Solidaire' }}</dd></div>
            <div><dt>Téléphone</dt><dd><a [href]="'tel:' + p.telephone">{{ p.telephone }}</a></dd></div>
            <div><dt>Gouvernorat</dt><dd>{{ p.gouvernorat }}</dd></div>
          </dl>
        </section>

        <section class="suppression">
          <div>
            <strong>Supprimer le profil fournisseur</strong>
            <p>Toutes vos offres seront aussi supprimées.</p>
            @if (erreur() && !edition()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
          </div>
          <button class="btn danger-clair" type="button" [disabled]="envoi()" (click)="confirmation.set(true)">Supprimer</button>
        </section>
      </div>

      @if (edition()) {
        <app-fenetre titre="Modifier mon profil" (ferme)="edition.set(false)">
          <app-formulaire-fournisseur action="Enregistrer" [initial]="p" [envoi]="envoi()" [erreur]="erreur()" (soumis)="enregistrer($event)">
            <button class="btn clair" type="button" (click)="edition.set(false)">Annuler</button>
          </app-formulaire-fournisseur>
        </app-fenetre>
      }
    }

    @if (confirmation()) {
      <app-fenetre titre="Supprimer votre profil ?" (ferme)="confirmation.set(false)">
        <p>Toutes vos offres seront aussi supprimées.</p>
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="confirmation.set(false)">Annuler</button>
          <button class="btn danger" type="button" (click)="supprimer()">Supprimer</button>
        </div>
      </app-fenetre>
    }
  `,
  styles: `
    .page-profil { width: min(860px, 100% - 32px); margin-inline: auto; padding-block: 24px 48px; }
    .retour { display: inline-block; margin-bottom: 14px; font-weight: 700; color: var(--fonce); text-decoration: none; }
    .carte { overflow: hidden; border: 1px solid var(--ligne); border-radius: 28px; background: #fff; box-shadow: var(--relief-petit); padding: 0 32px 32px; }
    .couverture { height: 110px; margin: 0 -32px; background: linear-gradient(120deg, #04045e, #0077b6 60%, #00b4d8); }
    .identite { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 18px; }
    .initiales { position: relative; display: grid; place-items: center; width: 96px; height: 96px; margin-top: -40px; border: 4px solid #fff; border-radius: 24px; background: #dceefe; color: var(--fonce); font: 800 30px var(--titres); }
    .nom { flex: 1; min-width: 200px; padding-top: 14px; }
    h1 { margin: 0 0 8px; font-size: 28px; overflow-wrap: anywhere; }
    .etiquettes { display: flex; flex-wrap: wrap; gap: 8px; }
    .etiquette { padding: 4px 12px; border-radius: 99px; background: var(--pale); color: var(--fonce); font-size: 13px; font-weight: 700; }
    .valide { background: #dcf5e7; color: #0a5637; }
    .message { margin: 18px 0 0; font-weight: 700; color: #0a5637; }
    dl, dd { margin: 0; }
    .chiffres { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 28px; border: 1px solid var(--ligne); border-radius: 18px; background: var(--brume); }
    .chiffres div { display: flex; flex-direction: column-reverse; align-items: center; padding: 16px 8px; text-align: center; }
    .chiffres div + div { border-left: 1px solid var(--ligne); }
    .chiffres dd { font: 800 26px var(--titres); color: var(--nuit); }
    dt { color: var(--gris); font-size: 13px; }
    h2 { margin: 30px 0 4px; font-size: 18px; }
    .informations { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px; }
    .informations div { padding: 14px 0; border-bottom: 1px solid var(--ligne); }
    .informations dd { margin-top: 3px; font-weight: 700; color: var(--nuit); overflow-wrap: anywhere; }
    .informations a { color: inherit; }
    .suppression { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-top: 20px; padding: 18px 24px; border: 1px solid #f3c4c4; border-radius: 22px; background: #fff; }
    .suppression p { margin: 4px 0 0; color: var(--gris); font-size: 14px; }
    @media (max-width: 600px) {
      .carte { padding: 0 18px 22px; }
      .couverture { margin: 0 -18px; }
      .informations { grid-template-columns: 1fr; }
    }
  `,
})
export class ProfilFournisseur {
  private readonly service = inject(FournisseurService);
  private readonly offreService = inject(OffreService);
  protected readonly courant = inject(FournisseurCourant);
  protected readonly offres = charger(() => this.offreService.mesOffres());
  protected readonly disponibles = computed(() => this.offres.donnees()?.filter((o) => o.statut === 'ACTIVE').length);
  protected readonly unites = computed(() =>
    this.offres.donnees()?.filter((o) => o.statut === 'ACTIVE').reduce((total, o) => total + o.quantiteDisponible, 0),
  );
  protected readonly initiales = computed(() =>
    (this.courant.fiche.donnees()?.nom ?? '').split(/\s+/).slice(0, 2).map((m) => m.charAt(0)).join('').toUpperCase(),
  );

  protected readonly edition = signal(false);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  protected readonly message = signal('');
  protected readonly confirmation = signal(false);

  protected ouvrir(): void {
    this.erreur.set('');
    this.message.set('');
    this.edition.set(true);
  }

  protected enregistrer(saisie: FournisseurSaisie): void {
    this.envoi.set(true);
    this.erreur.set('');
    this.service.modifier(saisie).subscribe({
      next: () => {
        this.envoi.set(false);
        this.edition.set(false);
        this.message.set('Modifications enregistrées.');
        this.courant.fiche.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }

  protected supprimer(): void {
    this.confirmation.set(false);
    this.envoi.set(true);
    this.erreur.set('');
    this.service.supprimer().subscribe({
      // la relecture revient à l'écran de création
      next: () => this.courant.fiche.relancer(),
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}