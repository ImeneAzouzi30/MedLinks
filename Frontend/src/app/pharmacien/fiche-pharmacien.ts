import { Component, computed, inject, signal } from '@angular/core';
import { Pharmacie, PharmacieRequest, StatutPharmacie } from '../modeles';
import { ActivationPharmacie } from '../partage/activation-pharmacie';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { EntetePage } from '../partage/entete-page';
import { charger, messageErreur } from '../services/chargement';
import { PharmacieService } from '../services/pharmacie.service';
import { FormulairePharmacie } from '../partage/formulaire-pharmacie';
import { PiecesPharmacie } from '../partage/pieces-pharmacie';
import { InterrupteurGarde } from './interrupteur-garde';
import { PharmacieCourante } from './pharmacie-courante';
import { SansPharmacie } from './sans-pharmacie';

@Component({
  selector: 'app-fiche-pharmacien',
  imports: [ActivationPharmacie, Attente, Avis, Badge, EntetePage, FormulairePharmacie, InterrupteurGarde, PiecesPharmacie, SansPharmacie],
  template: `
    @if (courante.pharmacie(); as p) {
      <app-entete-page titre="Ma pharmacie" [sousTitre]="notes[p.statut]">
        <div class="rangee"><app-badge [nom]="p.statut" />@if (!p.actif) {<app-badge nom="DESACTIVEE" />}</div>
      </app-entete-page>
      @if (p.statut === 'REJETEE') {
        <app-avis titre="Pharmacie rejetée par l’administrateur" [texte]="p.motifRejet ?? ''" />
      }
      @if (dossier.donnees(); as d) {
        @if (!d.pharmacien) {
          <app-avis titre="Vos coordonnées manquent" texte="Complétez la partie « Pharmacien » : l’administrateur en a besoin pour vérifier votre dossier." />
        }
        @if (piecesManquantes()) {
          <app-avis titre="Il manque des pièces à votre dossier" texte="Ajoutez l’autorisation d’ouverture et le diplôme : sans eux, l’administrateur ne peut pas valider votre pharmacie." />
        }
        <app-formulaire-pharmacie [dossier]="d" [action]="p.statut === 'REJETEE' ? 'Corriger et renvoyer' : ''" [envoi]="envoi()" [erreur]="erreur()" [message]="message()" (soumis)="enregistrer(p, $event)">
          <app-pieces-pharmacie [depot]="true" [pharmacieId]="p.id" [pieces]="pieces.donnees()" [verrouillees]="p.statut === 'VALIDEE'" (change)="pieces.relancer()" />
          @if (p.typePharmacie === 'JOUR') {<app-interrupteur-garde [pharmacie]="p" />}
          <app-activation-pharmacie [pharmacie]="p" (change)="courante.liste.relancer()" />
        </app-formulaire-pharmacie>
      } @else if (dossier.erreur()) {
        <app-avis titre="Fiche indisponible" [texte]="dossier.erreur()">
          <button class="btn danger" type="button" (click)="dossier.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Ouverture de votre fiche" />
      }
    } @else {
      <app-sans-pharmacie />
    }
  `,
  styles: `app-avis { margin-bottom: 24px; }`,
})
export class FichePharmacien {
  private readonly service = inject(PharmacieService);
  protected readonly courante = inject(PharmacieCourante);
  protected readonly dossier = charger(() => {
    const id = this.courante.pharmacieId();
    return id ? this.service.dossier(id) : undefined;
  });
  protected readonly pieces = charger(() => {
    const id = this.courante.pharmacieId();
    return id ? this.service.pieces(id) : undefined;
  });
  protected readonly piecesManquantes = computed(() =>
    (this.pieces.donnees()?.length ?? 2) < 2 && this.courante.pharmacie()?.statut !== 'VALIDEE');
  protected readonly notes: Record<StatutPharmacie, string> = {
    EN_ATTENTE: 'Un administrateur vérifie votre dossier. Les clients ne voient pas encore votre pharmacie.',
    VALIDEE: 'Changer le nom, l’adresse, le type ou votre identité relance la vérification et masque la pharmacie en attendant.',
    REJETEE: 'Corrigez la fiche selon le motif, puis renvoyez-la.',
  };
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  protected readonly message = signal('');

  protected enregistrer(avant: Pharmacie, p: PharmacieRequest): void {
    this.envoi.set(true);
    this.erreur.set('');
    this.message.set('');
    this.service.modifier(avant.id, p).subscribe({
      next: (apres) => {
        this.envoi.set(false);
        this.message.set(apres.statut === 'EN_ATTENTE' && avant.statut !== 'EN_ATTENTE' ? 'Envoyée à l’administrateur' : 'Modifications enregistrées');
        this.dossier.relancer();
        this.courante.liste.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
