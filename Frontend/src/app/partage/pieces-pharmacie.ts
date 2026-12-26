import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Piece, TypePiece } from '../modeles';
import { messageErreur } from '../services/chargement';
import { jourHeure } from '../services/formats';
import { PharmacieService } from '../services/pharmacie.service';

const TAILLE_MAX = 5 * 1024 * 1024;
const FORMATS = ['application/pdf', 'image/jpeg', 'image/png'];

/** Autorisation d'ouverture et diplôme : dépôt par le pharmacien, lecture par l'administrateur. */
@Component({
  selector: 'app-pieces-pharmacie',
  template: `
    <h2>Pièces justificatives</h2>
    @if (depot()) {<p class="gris">PDF, JPEG ou PNG, 5 Mo au plus. Elles servent à la vérification par l’administrateur.</p>}
    <ul>
      @for (l of lignes(); track l.type) {
        <li>
          <div>
            <strong>{{ l.nom }}</strong>
            @if (l.piece; as p) {
              <button class="lien" type="button" (click)="ouvrir(p)" [attr.aria-label]="'Ouvrir ' + p.nom + ' dans un nouvel onglet'">{{ p.nom }}</button>
              <span class="gris">Déposée {{ jourHeure(p.dateDepot) }}</span>
            } @else {<span class="faute">Manquante</span>}
          </div>
          @if (depot() && !(l.piece && verrouillees())) {
            <label class="btn clair" [class.occupe]="envoi()">{{ envoi() === l.type ? 'Envoi…' : l.piece ? 'Remplacer' : 'Ajouter' }}
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" [attr.aria-label]="(l.piece ? 'Remplacer : ' : 'Ajouter : ') + l.nom" [disabled]="!!envoi()" (change)="deposer(l.type, $event)" />
            </label>
          }
        </li>
      }
    </ul>
    @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
  `,
  styles: `
    :host { display: block; padding: 24px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    li:last-child { border-bottom: 0; }
    h2 { margin: 0; font-size: 24px; }
    p { margin: 6px 0 0; }
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding: 14px 0; border-bottom: 1px solid var(--ligne); }
    li div { flex: 1 1 180px; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; }
    .lien { max-width: 100%; text-align: left; overflow-wrap: anywhere; }
    label { position: relative; overflow: hidden; }
    label:focus-within { outline: 3px solid var(--turquoise); outline-offset: 2px; }
    .occupe { opacity: 0.55; }
    input { position: absolute; inset: 0; opacity: 0; font-size: 0; cursor: pointer; }
  `,
})
export class PiecesPharmacie {
  readonly pharmacieId = input.required<number>();
  readonly pieces = input<Piece[]>();
  /** Le pharmacien peut déposer ; l'administrateur consulte. */
  readonly depot = input(false);
  /** Pharmacie validée : une pièce déjà vérifiée ne change plus. */
  readonly verrouillees = input(false);
  readonly change = output<void>();

  protected readonly service = inject(PharmacieService);
  protected readonly jourHeure = jourHeure;
  protected readonly envoi = signal<TypePiece | undefined>(undefined);
  protected readonly erreur = signal('');
  protected readonly lignes = computed(() => {
    const liste = this.pieces();
    if (!liste) return [];
    return ([['AUTORISATION', 'Autorisation d’ouverture'], ['DIPLOME', 'Diplôme de pharmacien']] as [TypePiece, string][])
      .map(([type, nom]) => ({ type, nom, piece: liste.find((p) => p.type === type) }));
  });

  protected ouvrir(p: Piece): void {
    this.erreur.set('');
    // ouvert dès le clic : après la réponse, le navigateur bloquerait l'onglet
    const onglet = window.open('', '_blank');
    this.service.lirePiece(this.pharmacieId(), p.id).subscribe({
      next: (fichier) => {
        const adresse = URL.createObjectURL(fichier);
        if (onglet) onglet.location.href = adresse;
        else this.erreur.set('Autorisez les fenêtres de ce site pour ouvrir la pièce.');
        setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
      },
      error: (e: unknown) => {
        onglet?.close();
        this.erreur.set(messageErreur(e));
      },
    });
  }

  protected deposer(type: TypePiece, e: Event): void {
    const champ = e.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    // permet de choisir de nouveau le même fichier après une erreur
    champ.value = '';
    if (!fichier) return;
    this.erreur.set(!FORMATS.includes(fichier.type) ? 'Choisissez un PDF, une image JPEG ou PNG.'
      : fichier.size > TAILLE_MAX ? 'Ce fichier dépasse 5 Mo. Choisissez-en un plus léger.' : '');
    if (this.erreur()) return;
    this.envoi.set(type);
    this.service.deposerPiece(this.pharmacieId(), type, fichier).subscribe({
      next: () => {
        this.envoi.set(undefined);
        this.change.emit();
      },
      error: (err: unknown) => {
        this.envoi.set(undefined);
        this.erreur.set(messageErreur(err));
      },
    });
  }
}
