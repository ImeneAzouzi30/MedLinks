import { Directive, ElementRef, inject } from '@angular/core';

/** Au clic, une onde part du doigt ou de la souris, puis le lien s'ouvre. */
@Directive({
  selector: 'a[appEclat]',
  host: { '(pointerdown)': 'onde($event)' },
})
export class Eclat {
  private readonly lien = inject<ElementRef<HTMLAnchorElement>>(ElementRef).nativeElement;
  private pret = false;

  constructor() {
    // en capture : avant routerLink, qui partirait sans laisser voir l'onde
    this.lien.addEventListener('click', (e) => this.retarder(e), true);
  }

  protected onde(e: { clientX: number; clientY: number }) {
    const cadre = this.lien.getBoundingClientRect();
    const rond = document.createElement('span');
    rond.className = 'onde';
    rond.style.left = `${e.clientX ? e.clientX - cadre.left : cadre.width / 2}px`;
    rond.style.top = `${e.clientY ? e.clientY - cadre.top : cadre.height / 2}px`;
    rond.style.setProperty('--taille', `${2 * Math.hypot(cadre.width, cadre.height)}px`);
    this.lien.append(rond);
    setTimeout(() => rond.remove(), 650);
  }

  private retarder(e: MouseEvent) {
    const nouvelOnglet = e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0;
    if (this.pret || nouvelOnglet || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.pret = false;
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (this.lien.classList.contains('choisi')) return;
    if (e.detail === 0) this.onde({ clientX: 0, clientY: 0 }); // au clavier
    this.lien.classList.add('choisi');
    setTimeout(() => {
      this.lien.classList.remove('choisi');
      this.pret = true;
      this.lien.click();
    }, 260);
  }
}
