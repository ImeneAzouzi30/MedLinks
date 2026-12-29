import { afterRenderEffect, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { Message } from '../modeles';

// un seul sur téléphone, pour ne pas couvrir la page
const VISIBLES = matchMedia('(max-width: 600px)').matches ? 1 : 3;
const DUREE = 8_000;

/**
 * Notifications affichées à leur arrivée : elles sortent du bouton « Notifications » du menu. Celles qui attendaient déjà à l'ouverture sont comptées dans le menu.
 * Fermer un toast ne marque rien comme lu : le message reste dans la page Notifications.
 */
@Component({
  selector: 'app-toasts',
  imports: [RouterLink],
  host: { '(window:scroll)': 'placer()', '(window:resize)': 'placer()' },
  template: `
    <div role="status" [style.top.px]="place().haut" [style.bottom.px]="place().bas" [style.left.px]="place().gauche" (mouseenter)="survol.set(true)" (mouseleave)="survol.set(false)" (focusin)="survol.set(true)" (focusout)="survol.set(false)">
      @for (m of visibles(); track m.cle) {
        <section [class]="'monte ' + m.ton">
          <strong>{{ m.titre }}</strong>
          <button class="fermer" type="button" [attr.aria-label]="'Fermer : ' + m.titre" (click)="fermer([m])">×</button>
          <p>{{ m.texte }}</p>
          <a class="lien" [routerLink]="m.lien" [queryParams]="m.parametres" (click)="fermer([m]); lu.emit(m)">{{ m.action }}</a>
        </section>
      }
      @if (pile().length > visibles().length) {
        <a class="btn nuit" [routerLink]="page()">Voir les {{ pile().length }} notifications</a>
      }
    </div>
  `,
  styles: `
    div { position: fixed; top: 12px; right: 20px; z-index: 20; width: min(380px, calc(100vw - 40px)); display: flex; flex-direction: column; gap: 10px; }
    section { display: grid; grid-template-columns: 1fr auto; align-items: center; padding: 8px 8px 8px 20px; border-radius: 28px; background: var(--nuit); color: #fff; box-shadow: var(--relief-plaque); }
    .succes { background: #0a4a30; }
    .alerte { background: #7a1414; }
    strong { font: 700 18px var(--titres); }
    p { grid-column: 1 / -1; margin: 0; padding-right: 12px; line-height: 1.45; overflow-wrap: anywhere; }
    .lien { grid-column: 1 / -1; justify-self: start; color: #fff; }
    .fermer { width: 44px; height: 44px; border: 0; border-radius: 50%; background: none; color: inherit; font-size: 26px; line-height: 1; cursor: pointer; }
    .btn { align-self: flex-end; }
  `,
})
export class Toasts {
  readonly messages = input<Message[]>();
  /** Page qui conserve toutes les notifications. */
  readonly page = input.required<string>();
  readonly lu = output<Message>();

  private readonly router = inject(Router);
  private readonly adresse = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)),
    { initialValue: this.router.url },
  );
  private readonly fermes = signal<ReadonlySet<string>>(new Set());
  protected readonly survol = signal(false);
  private readonly ouvert = signal(false);
  protected readonly place = signal<{ haut: number | null; bas: number | null; gauche: number | null }>({ haut: null, bas: null, gauche: null });
  protected readonly pile = computed(() => (this.ouvert() && this.messages()?.filter((m) => !m.lue && !this.fermes().has(m.cle))) || []);
  protected readonly visibles = computed(() => (this.adresse() === this.page() ? [] : this.pile().slice(0, VISIBLES)));

  constructor() {
    afterRenderEffect(() => {
      if (this.visibles().length) this.placer();
    });
    effect(() => {
      const deja = this.messages();
      if (!deja || this.ouvert()) return;
      this.fermer(deja);
      this.ouvert.set(true);
    });
    // déjà visibles dans la page Notifications
    effect(() => {
      if (this.adresse() === this.page() && this.pile().length) this.fermer(this.pile());
    });
    // un refus ou un rejet reste affiché jusqu'à ce qu'on le ferme
    effect((nettoyer) => {
      const passagers = this.pile().filter((m) => m.ton !== 'alerte');
      if (!passagers.length || this.survol()) return;
      const minuterie = setTimeout(() => this.fermer(passagers), DUREE);
      nettoyer(() => clearTimeout(minuterie));
    });
  }

  /** Sous le bouton ; à sa droite dans une barre latérale ; au-dessus si le menu est en bas (téléphone). */
  protected placer(): void {
    const bouton = document.querySelector(`a[href="${this.page()}"]`)?.getBoundingClientRect();
    if (!bouton || !bouton.width) return;
    const largeur = Math.min(380, innerWidth - 40);
    const borner = (x: number) => Math.max(12, Math.min(x, innerWidth - largeur - 20));
    const lateral = bouton.right < innerWidth / 3 && innerWidth > 800 && bouton.top > 200;
    const enBas = bouton.top > innerHeight * 0.7 && !lateral;
    this.place.set(
      lateral ? { haut: Math.max(12, Math.min(bouton.top, innerHeight - 260)), bas: null, gauche: bouton.right + 16 }
      : enBas ? { haut: null, bas: innerHeight - bouton.top + 10, gauche: borner(bouton.right - largeur) }
      : { haut: Math.max(12, bouton.bottom + 10), bas: null, gauche: borner(bouton.right - largeur) },
    );
  }

  protected fermer(messages: Message[]): void {
    // le bouton cliqué disparaît : sans cela, le survol resterait actif
    this.survol.set(false);
    this.fermes.update((f) => new Set([...f, ...messages.map((m) => m.cle)]));
  }
}