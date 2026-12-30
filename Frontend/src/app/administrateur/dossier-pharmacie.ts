import { Component, computed, inject, input, linkedSignal, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, switchMap, throwError } from 'rxjs';
import { Pharmacie } from '../modeles';
import { ActivationPharmacie } from '../partage/activation-pharmacie';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { Carte } from '../partage/carte';
import { EntetePage } from '../partage/entete-page';
import { Fenetre } from '../partage/fenetre';
import { FenetreMotif } from '../partage/fenetre-motif';
import { PiecesPharmacie } from '../partage/pieces-pharmacie';
import { AdresseService } from '../services/adresse.service';
import { charger, messageErreur } from '../services/chargement';
import { chercherAdresse, horaires, jourHeure, positionSurCarte } from '../services/formats';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';
import { ComptePharmacie } from './compte-pharmacie';

/** Tout ce que l'administrateur vérifie avant de valider ou de rejeter une pharmacie. */
@Component({
  selector: 'app-dossier-pharmacie',
  imports: [ActivationPharmacie, Attente, Avis, Badge, Carte, ComptePharmacie, EntetePage, Fenetre, FenetreMotif, FormsModule, PiecesPharmacie, RouterLink],
  template: `
    @if (dossier.donnees(); as d) {
      @let p = d.pharmacie;
      <app-entete-page [titre]="p.nom" [sousTitre]="d.dateDemande ? 'Demande envoyée ' + jourHeure(d.dateDemande) : 'Date de la demande inconnue'">
        <div class="rangee">
          <app-badge [nom]="p.statut" />
          @if (!p.actif) {<app-badge nom="DESACTIVEE" />}
          <a class="lien" routerLink="/administrateur/pharmacies">Retour à la liste</a>
        </div>
      </app-entete-page>
      <div class="colonnes">
        <div class="infos">
          <section>
            <h2>Pharmacien</h2>
            @if (d.pharmacien; as f) {
              <dl>
                <dt>Nom</dt><dd>{{ f.prenom }} {{ f.nom }}</dd>
                <dt>N° d’inscription à l’Ordre</dt><dd><strong>{{ f.numeroOrdre }}</strong></dd>
                <dt>Téléphone</dt><dd><a class="lien" [href]="'tel:' + f.telephone">{{ f.telephone }}</a></dd>
                <dt>E-mail</dt><dd><a class="lien" [href]="'mailto:' + f.email">{{ f.email }}</a></dd>
              </dl>
            } @else {
              <app-avis titre="Coordonnées manquantes" texte="Le pharmacien doit compléter sa fiche. La validation est bloquée en attendant." />
            }
          </section>
          <section>
            <h2>Pharmacie</h2>
            <dl>
              <dt>Adresse postale</dt><dd>{{ p.adresse }}, {{ p.ville }}</dd>
              <dt>Téléphone</dt><dd>@if (p.telephone) {<a class="lien" [href]="'tel:' + p.telephone">{{ p.telephone }}</a>} @else {Non renseigné}</dd>
              <dt>Type</dt><dd>{{ p.typePharmacie === 'JOUR' ? 'Pharmacie de jour' : 'Pharmacie de nuit' }}</dd>
              <dt>Horaires</dt><dd>{{ horaires(p) }}</dd>
              @if (p.motifRejet) {<dt>{{ p.statut === 'REJETEE' ? 'Motif du rejet' : 'Motif du rejet précédent' }}</dt><dd>{{ p.motifRejet }}</dd>}
            </dl>
          </section>
          <app-compte-pharmacie [pharmacie]="p" (change)="dossier.relancer()" />
          <app-pieces-pharmacie [depot]="true" [pharmacieId]="p.id" [pieces]="pieces.donnees()" [verrouillees]="p.statut === 'VALIDEE'" (change)="pieces.relancer()" />
          @if (pieces.erreur()) {<app-avis titre="Pièces indisponibles" [texte]="pieces.erreur()" />}
          <section>
            <h2>Historique des décisions</h2>
            @if (decisions.donnees(); as liste) {
              <ul class="sans-puces">
                @for (n of liste; track n.id) {
                  @if (n.type !== 'RETRAIT') {
                  <li><app-badge [nom]="n.type === 'REJET' ? 'REJETEE' : 'VALIDEE'" /><span class="gris">{{ jourHeure(n.date) }}</span>@if (n.type === 'REJET') {<span class="motif">{{ n.message }}</span>}</li>
                  }
                } @empty {<li class="gris">Aucune décision enregistrée.</li>}
              </ul>
            } @else if (decisions.erreur()) {<p class="erreur-champ">{{ decisions.erreur() }}</p>}
          </section>
          @if (p.statut !== 'VALIDEE') {
            <section class="bloc">
              <h2>Vérification</h2>
              @for (point of points; track point; let i = $index) {
                <label class="point"><input type="checkbox" [name]="'point' + i" [disabled]="!d.pharmacien" [ngModel]="coches()[i]" (ngModelChange)="cocher(i, $event)" />{{ point }}</label>
              }
              @if (erreur() && !fenetre()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
              <div class="rangee decision">
                <button class="btn" type="button" [disabled]="!complet() || !d.pharmacien || !piecesCompletes() || envoi()" (click)="decider(service.valider(p.id))">Valider</button>
                @if (p.statut === 'EN_ATTENTE') {
                  <button class="btn danger-clair" type="button" [disabled]="envoi()" (click)="ouvrir('rejet')">Rejeter</button>
                }
                @if (!piecesCompletes()) {<span class="gris">Il manque des pièces : ajoutez-les plus haut, ou attendez que le pharmacien les dépose.</span>} @else if (!complet()) {<span class="gris">Cochez tous les points pour valider.</span>}
              </div>
            </section>
          }
        </div>
        <div class="cote">
          <div>
            <app-carte [lieux]="[p]" />
            <div class="rangee liens">
              <a class="lien" target="_blank" rel="noopener" [href]="positionSurCarte(p)">Voir ce point dans Google Maps</a>
              <a class="lien" target="_blank" rel="noopener" [href]="chercherAdresse(p)">Chercher l’adresse écrite</a>
            </div>
            <p class="gris">Les deux doivent mener au même endroit.</p>
            @if (adressePoint.donnees(); as a) {<p class="point-adresse">Adresse du point : <strong>{{ a.adresse }}, {{ a.ville }}</strong></p>}
          </div>
          <app-activation-pharmacie [pharmacie]="p" (change)="dossier.relancer()" />
          <div class="rangee entre">
            <a class="lien" [routerLink]="['/administrateur/pharmacies', p.id, 'modifier']">Modifier la fiche</a>
            <button class="lien rouge" type="button" [disabled]="envoi()" (click)="ouvrir('suppression')">Supprimer définitivement</button>
          </div>
        </div>
      </div>

      @if (fenetre() === 'rejet') {
        <app-fenetre-motif [titre]="'Rejeter ' + p.nom + ' ?'" explication="Le pharmacien lit votre motif, corrige sa fiche et peut la renvoyer."
          libelle="Motif du rejet" action="Rejeter" [erreur]="erreur()" [envoi]="envoi()"
          (confirme)="decider(service.rejeter(p.id, $event))" (ferme)="fermer()" />
      }
      @if (fenetre() === 'suppression') {
        <app-fenetre [titre]="'Supprimer ' + p.nom + ' ?'" (ferme)="fermer()">
          <p>La pharmacie et tout son stock seront supprimés définitivement. Pour la retirer du site sans rien perdre, désactivez-la.</p>
          @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
          <div class="actions-fenetre">
            <button class="btn clair" type="button" (click)="fermer()">Garder</button>
            <button class="btn danger" type="button" [disabled]="envoi()" (click)="supprimer(p)">Supprimer</button>
          </div>
        </app-fenetre>
      }
    } @else if (dossier.erreur()) {
      <app-avis titre="Dossier indisponible" [texte]="dossier.erreur()">
        <button class="btn danger" type="button" (click)="dossier.relancer()">Réessayer</button>
        <a class="btn danger-clair" routerLink="/administrateur/pharmacies">Retour à la liste</a>
      </app-avis>
    } @else {
      <app-attente titre="Ouverture du dossier" />
    }
  `,
  styles: `
    .infos { flex: 3 1 420px; display: flex; flex-direction: column; gap: 32px; }
    .cote { flex: 2 1 340px; display: flex; flex-direction: column; gap: 24px; }
    app-carte { height: 300px; }
    .infos > section:not(.bloc), app-activation-pharmacie { padding: 24px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    h2 { margin: 0 0 12px; font-size: 26px; }
    dl { display: grid; grid-template-columns: minmax(120px, 210px) 1fr; gap: 0 18px; margin: 0; }
    dt, dd { display: flex; align-items: center; min-height: 44px; margin: 0; min-width: 0; overflow-wrap: anywhere; }
    dt { color: var(--gris); }
    dd .lien { min-width: 0; overflow-wrap: anywhere; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; padding: 10px 0; border-bottom: 1px solid var(--ligne); }
    .motif { flex: 1 1 100%; overflow-wrap: anywhere; }
    .point { display: flex; align-items: center; gap: 12px; min-height: 44px; }
    .point input { flex: none; width: 22px; height: 22px; margin: 0; accent-color: var(--bleu); }
    .decision { margin-top: 16px; }
    .liens { gap: 0 20px; margin-top: 6px; }
    .cote p { margin: 0; }
    .cote .point-adresse { margin-top: 8px; }
    @media (max-width: 600px) { .infos, .cote { flex-basis: 100%; } }
  `,
})
export class DossierPharmacie {
  readonly id = input.required({ transform: numberAttribute });
  protected readonly service = inject(PharmacieService);
  private readonly adresses = inject(AdresseService);
  private readonly reservations = inject(ReservationService);
  private readonly router = inject(Router);
  protected readonly jourHeure = jourHeure;
  protected readonly horaires = horaires;
  protected readonly positionSurCarte = positionSurCarte;
  protected readonly chercherAdresse = chercherAdresse;

  protected readonly dossier = charger(() => this.service.dossier(this.id()));
  protected readonly pieces = charger(() => this.service.pieces(this.id()));
  protected readonly piecesCompletes = computed(() => this.pieces.donnees()?.length === 2);
  protected readonly decisions = charger(() => this.service.notifications(this.id()));
  private readonly lieu = computed(() => {
    const p = this.dossier.donnees()?.pharmacie;
    return p && { latitude: p.latitude, longitude: p.longitude };
  }, { equal: (a, b) => a?.latitude === b?.latitude && a?.longitude === b?.longitude });
  /** Aide facultative : rien ne s'affiche si elle échoue. */
  protected readonly adressePoint = charger(() => {
    const p = this.lieu();
    return p && this.adresses.depuisPosition(p);
  });
  protected readonly points = [
    'L’identité du pharmacien est confirmée',
    'Le numéro d’inscription à l’Ordre est exact',
    'L’adresse correspond au point sur la carte',
    'Les deux pièces sont lisibles et au nom du pharmacien',
  ];
  // un dossier relu est à vérifier de nouveau
  protected readonly coches = linkedSignal(() => {
    this.dossier.donnees();
    return this.points.map(() => false);
  });
  protected readonly complet = computed(() => this.coches().every(Boolean));
  protected readonly fenetre = signal<'rejet' | 'suppression' | undefined>(undefined);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected cocher(i: number, valeur: boolean): void {
    this.coches.update((c) => c.map((v, j) => (j === i ? valeur : v)));
  }

  protected ouvrir(f: 'rejet' | 'suppression'): void {
    this.erreur.set('');
    this.fenetre.set(f);
  }

  protected fermer(): void {
    this.fenetre.set(undefined);
    this.erreur.set('');
  }

  protected decider(requete: Observable<unknown>): void {
    this.envoyer(requete, () => {
      this.dossier.relancer();
      this.decisions.relancer();
    });
  }

  /** Refusée tant qu'un client attend une réponse ou doit retirer son médicament. */
  protected supprimer(p: Pharmacie): void {
    this.envoyer(
      this.reservations.dePharmacie(p.id).pipe(
        switchMap((liste) => {
          const n = liste.filter((r) => r.statut === 'EN_ATTENTE' || r.statut === 'CONFIRMEE').length;
          return n
            ? throwError(() => new Error(`Suppression impossible : ${n} réservation${n > 1 ? 's' : ''} en attente ou à retirer.`))
            : this.service.supprimer(p.id);
        }),
      ),
      () => this.router.navigate(['/administrateur/pharmacies']),
    );
  }

  private envoyer(requete: Observable<unknown>, suite: () => void): void {
    this.envoi.set(true);
    this.erreur.set('');
    requete.subscribe({
      next: () => {
        this.envoi.set(false);
        this.fenetre.set(undefined);
        suite();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
