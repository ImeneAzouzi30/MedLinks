import { HttpErrorResponse } from '@angular/common/http';
import { computed, effect, signal, untracked } from '@angular/core';
import { catchError, exhaustMap, map, Observable, of, timer } from 'rxjs';

/**
 * Suit une lecture de l'API : données, erreur, relance.
 * La lecture recommence quand un signal lu dans `source` change, et toutes les `intervalle` ms si demandé.
 * À appeler dans un constructeur ou un champ de classe.
 */
export function charger<T>(source: () => Observable<T> | undefined, intervalle = 0) {
  const donnees = signal<T | undefined>(undefined);
  const erreur = signal('');
  const essai = signal(0);
  const flux = computed(source);
  let precedent: Observable<T> | undefined;

  effect((nettoyer) => {
    const f = flux();
    essai();
    untracked(() => {
      if (f !== precedent) donnees.set(undefined);
      precedent = f;
      erreur.set('');
      if (!f) return;
      const abonnement = (intervalle ? timer(0, intervalle) : of(0))
        .pipe(exhaustMap(() => f.pipe(map((v) => ({ v })), catchError((e: unknown) => of({ e })))))
        .subscribe((r) => {
          if ('v' in r) {
            donnees.set(r.v);
            erreur.set('');
          } else {
            erreur.set(messageErreur(r.e));
          }
        });
      nettoyer(() => abonnement.unsubscribe());
    });
  });

  return {
    donnees: donnees.asReadonly(),
    erreur: erreur.asReadonly(),
    enCours: computed(() => !!flux() && donnees() === undefined && !erreur()),
    relancer: () => essai.update((n) => n + 1),
  };
}

export function messageErreur(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    // 0 : Gateway arrêtée ; 500 et plus : service arrêté derrière la Gateway
    if (e.status === 0 || e.status >= 500) return 'Le service ne répond pas. Réessayez dans quelques minutes.';
    const corps = e.error as { message?: string; champs?: Record<string, string> } | null;
    if (corps?.champs) return Object.values(corps.champs).join(' ');
    if (corps?.message) return corps.message;
  }
  // refus décidé par le frontend
  if (e instanceof Error && !(e instanceof HttpErrorResponse)) return e.message;
  return 'L’opération n’a pas abouti. Réessayez.';
}
