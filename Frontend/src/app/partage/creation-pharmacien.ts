import { Component, computed, ElementRef, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { messageErreur } from '../services/chargement';
import { CompteService } from '../services/compte.service';
import { Fenetre } from './fenetre';
import { allerALaFaute, EMAIL, NOM, TELEPHONE } from './saisie';

// sans caractères qui se confondent : 0 O, 1 l I
const LETTRES = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function motDePasseProvisoire(): string {
  const lettres: string[] = [];
  while (lettres.length < 12) {
    const n = crypto.getRandomValues(new Uint8Array(1))[0];
    // au-delà, certaines lettres sortiraient plus souvent
    if (n < 256 - (256 % LETTRES.length)) lettres.push(LETTRES[n % LETTRES.length]);
  }
  return lettres.join('');
}

/** L'administrateur ouvre un compte pharmacien, puis transmet le mot de passe provisoire affiché une seule fois. */
@Component({
  selector: 'app-creation-pharmacien',
  imports: [Fenetre, FormsModule],
  template: `
    <app-fenetre [titre]="cree() ? 'Compte créé' : 'Créer un compte pharmacien'" (ferme)="fermer()">
      @if (cree(); as c) {
        <p>Donnez ces informations à {{ v().prenom }} {{ v().nom }}. Le mot de passe ne sera plus affiché.</p>
        <dl>
          <dt>E-mail</dt><dd>{{ v().email.trim() }}</dd>
          <dt>Mot de passe provisoire</dt><dd><strong class="secret">{{ c.motDePasse }}</strong></dd>
        </dl>
        <div class="actions-fenetre"><button class="btn" type="button" (click)="fermer()">J’ai noté le mot de passe</button></div>
      } @else {
        <!-- pas de <form> : la fenêtre s'ouvre aussi depuis le formulaire de la pharmacie -->
        <div class="saisie" (keydown.enter)="$event.preventDefault(); creer()">
          <label class="champ">Prénom
            <input name="cp-prenom" maxlength="255" autocomplete="off" [ngModel]="v().prenom" (ngModelChange)="changer({ prenom: $event })" [attr.aria-invalid]="!!visibles().prenom" />
            @if (visibles().prenom; as f) {<span class="faute">{{ f }}</span>}
          </label>
          <label class="champ">Nom de famille
            <input name="cp-nom" maxlength="255" autocomplete="off" [ngModel]="v().nom" (ngModelChange)="changer({ nom: $event })" [attr.aria-invalid]="!!visibles().nom" />
            @if (visibles().nom; as f) {<span class="faute">{{ f }}</span>}
          </label>
          <label class="champ">E-mail
            <input name="cp-email" type="email" maxlength="255" autocomplete="off" placeholder="nom@exemple.tn" [ngModel]="v().email" (ngModelChange)="changer({ email: $event })" [attr.aria-invalid]="!!visibles().email" />
            @if (visibles().email; as f) {<span class="faute">{{ f }}</span>}
          </label>
          <label class="champ">Téléphone
            <input name="cp-telephone" type="tel" maxlength="20" autocomplete="off" placeholder="20 000 000" [ngModel]="v().telephone" (ngModelChange)="changer({ telephone: $event })" [attr.aria-invalid]="!!visibles().telephone" />
            @if (visibles().telephone; as f) {<span class="faute">{{ f }}</span>}
          </label>
        </div>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" [disabled]="envoi()" (click)="fermer()">Annuler</button>
          <button class="btn" type="button" [disabled]="envoi()" (click)="creer()">{{ envoi() ? 'Création…' : 'Créer le compte' }}</button>
        </div>
      }
    </app-fenetre>
  `,
  styles: `
    .saisie { display: grid; gap: 14px; }
    dl { display: grid; gap: 4px; margin: 0 0 18px; }
    dt { color: var(--gris); }
    dd { margin: 0 0 8px; overflow-wrap: anywhere; }
    .secret { font-size: 22px; letter-spacing: 0.06em; user-select: all; }
  `,
})
export class CreationPharmacien {
  /** Fenêtre fermée, avec le numéro du compte s'il a été créé. */
  readonly ferme = output<number | undefined>();
  private readonly service = inject(CompteService);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly v = signal({ prenom: '', nom: '', email: '', telephone: '' });
  protected readonly cree = signal<{ id: number; motDePasse: string } | undefined>(undefined);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  private readonly tente = signal(false);
  private readonly fautes = computed(() => {
    const v = this.v();
    return {
      prenom: NOM.test(v.prenom.trim()) ? '' : 'Écrivez le prénom, avec des lettres.',
      nom: NOM.test(v.nom.trim()) ? '' : 'Écrivez le nom, avec des lettres.',
      email: EMAIL.test(v.email.trim()) ? '' : 'Écrivez un e-mail complet, par exemple nom@exemple.tn.',
      telephone: TELEPHONE.test(v.telephone.trim()) ? '' : 'Il faut 8 chiffres, par exemple 20 000 000.',
    };
  });
  protected readonly visibles = computed<Partial<ReturnType<typeof this.fautes>>>(() => (this.tente() ? this.fautes() : {}));

  protected changer(v: Partial<{ prenom: string; nom: string; email: string; telephone: string }>): void {
    this.v.update((a) => ({ ...a, ...v }));
  }

  protected fermer(): void {
    if (!this.envoi()) this.ferme.emit(this.cree()?.id);
  }

  protected creer(): void {
    if (this.envoi()) return;
    this.tente.set(true);
    if (Object.values(this.fautes()).some(Boolean)) {
      allerALaFaute(this.hote.nativeElement);
      return;
    }
    const { prenom, nom, email, telephone } = this.v();
    const motDePasse = motDePasseProvisoire();
    this.envoi.set(true);
    this.erreur.set('');
    this.service.creerPharmacien({ prenom: prenom.trim(), nom: nom.trim(), email: email.trim(), telephone: telephone.trim(), motDePasse }).subscribe({
      next: ({ id }) => {
        this.envoi.set(false);
        this.cree.set({ id, motDePasse });
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
