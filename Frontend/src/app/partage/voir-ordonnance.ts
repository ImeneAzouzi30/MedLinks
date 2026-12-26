import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { finalize, forkJoin } from 'rxjs';
import { messageErreur } from '../services/chargement';
import { Ordonnance, OrdonnanceService } from '../services/ordonnance.service';
import { Fenetre } from './fenetre';
import { Icone } from './icone';

const IMAGES = ['image/jpeg', 'image/png'];

/** Bouton qui ouvre le document d'une ordonnance : pour son client, ou la pharmacie qui a la réservation. */
@Component({
  selector: 'app-voir-ordonnance',
  imports: [Fenetre, Icone],
  template: `
    <button class="btn clair" type="button" [class.long]="pour()" [disabled]="lecture()" (click)="ouvrir()"><app-icone nom="document" />{{ lecture() ? 'Ouverture…' : pour() ? 'Ordonnance : ' + pour() : 'Voir l’ordonnance' }}</button>
    @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
    @if (ordonnance(); as o) {
      <app-fenetre [titre]="'Ordonnance du Dr ' + o.doctorName" (ferme)="fermer()">
        <p>Écrite le {{ jour(o.issueDate) }}</p>
        @if (image()) {<img [src]="adresse()" alt="Document de l’ordonnance" />} @else {<iframe [src]="cadre()" title="Document de l’ordonnance"></iframe>}
        <div class="actions-fenetre">
          <a class="btn clair" target="_blank" rel="noopener" [href]="adresse()">Ouvrir en grand</a>
          <button class="btn" type="button" (click)="fermer()">Fermer</button>
        </div>
      </app-fenetre>
    }
  `,
  styles: `
    :host { display: inline-block; }
    .btn { min-height: 40px; padding-inline: 16px; font-size: 15px; }
    .long { white-space: normal; }
    p { margin: 0 0 12px; }
    img, iframe { display: block; width: 100%; box-sizing: border-box; border: 1.5px solid var(--contour); border-radius: 18px; background: #fff; }
    img { max-height: 60vh; object-fit: contain; }
    iframe { height: 60vh; }
  `,
})
export class VoirOrdonnance {
  readonly id = input.required<string>();
  /** Médicaments concernés, quand un panier a plusieurs ordonnances. */
  readonly pour = input('');
  private readonly service = inject(OrdonnanceService);
  private readonly assainir = inject(DomSanitizer);
  protected readonly ordonnance = signal<Ordonnance | undefined>(undefined);
  protected readonly adresse = signal('');
  protected readonly cadre = signal<SafeResourceUrl | undefined>(undefined);
  protected readonly image = signal(false);
  protected readonly lecture = signal(false);
  protected readonly erreur = signal('');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.fermer());
  }

  protected jour(date: string): string {
    return new Date(date + 'T00:00').toLocaleDateString('fr-FR');
  }

  protected ouvrir(): void {
    this.lecture.set(true);
    this.erreur.set('');
    forkJoin([this.service.lire(this.id()), this.service.document(this.id())])
      .pipe(finalize(() => this.lecture.set(false)))
      .subscribe({
        next: ([ordonnance, fichier]) => {
          // le fichier vient d'un client : une page web déguisée ne doit jamais s'exécuter ici
          if (![...IMAGES, 'application/pdf'].includes(fichier.type)) {
            this.erreur.set('Ce fichier n’est ni un PDF ni une image : il ne peut pas être affiché.');
            return;
          }
          const adresse = URL.createObjectURL(fichier);
          this.adresse.set(adresse);
          this.image.set(IMAGES.includes(fichier.type));
          this.cadre.set(this.assainir.bypassSecurityTrustResourceUrl(adresse + '#navpanes=0&view=FitH'));
          this.ordonnance.set(ordonnance);
        },
        error: (e: unknown) => this.erreur.set(messageErreur(e)),
      });
  }

  protected fermer(): void {
    if (this.adresse()) URL.revokeObjectURL(this.adresse());
    this.adresse.set('');
    this.ordonnance.set(undefined);
  }
}
