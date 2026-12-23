import { afterNextRender, Component, DestroyRef, effect, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import * as L from 'leaflet';
import { Lieu } from '../modeles';

const TUNIS: L.LatLngTuple = [36.8065, 10.1815];

/** Carte OpenStreetMap avec un repère par pharmacie. */
@Component({
  selector: 'app-carte',
  template: `<div #zone role="region" [attr.aria-label]="modifiable() ? 'Carte : cliquez pour placer la pharmacie' : 'Carte des pharmacies'"></div>`,
  styles: `
    :host { display: block; height: 360px; }
    div { height: 100%; box-sizing: border-box; border: 8px solid var(--pate); border-radius: 34px; box-shadow: 0 14px 28px -8px rgb(2 62 138 / 0.25); background: #eaf1ec; isolation: isolate; font: inherit; }
  `,
})
export class Carte {
  readonly lieux = input.required<Pick<Lieu, 'id' | 'nom' | 'latitude' | 'longitude'>[]>();
  readonly numerotee = input(false);
  readonly modifiable = input(false);
  readonly deplace = output<{ latitude: number; longitude: number }>();

  private readonly zone = viewChild.required<ElementRef<HTMLElement>>('zone');
  private readonly carte = signal<L.Map | undefined>(undefined);
  private readonly reperes = L.layerGroup();
  private cadre = '';

  constructor() {
    afterNextRender(() => {
      // la molette fait défiler la page, pas la carte
      const carte = L.map(this.zone().nativeElement, { scrollWheelZoom: false }).setView(TUNIS, 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(carte);
      this.reperes.addTo(carte);
      carte.on('click', (e) => this.deplacer(e.latlng));
      this.carte.set(carte);
    });
    effect(() => {
      const carte = this.carte();
      if (carte) this.dessiner(carte);
    });
    inject(DestroyRef).onDestroy(() => this.carte()?.remove());
  }

  private dessiner(carte: L.Map): void {
    const lieux = this.lieux();
    this.reperes.clearLayers();
    lieux.forEach((p, i) => {
      const repere = L.marker([p.latitude, p.longitude], {
        icon: icone(this.numerotee() ? i + 1 : 0, i),
        title: p.nom,
        alt: p.nom,
        draggable: this.modifiable(),
      }).addTo(this.reperes);
      repere.on('dragend', () => this.deplacer(repere.getLatLng()));
    });
    // on ne recadre pas quand le pharmacien vient de déplacer son repère
    const cadre = lieux.map((p) => p.id).join();
    if (!lieux.length || cadre === this.cadre) return;
    this.cadre = cadre;
    carte.fitBounds(L.latLngBounds(lieux.map((p) => [p.latitude, p.longitude])), { padding: [50, 60], maxZoom: 15, animate: false });
  }

  private deplacer(p: L.LatLng): void {
    if (!this.modifiable()) return;
    const q = p.wrap();
    this.deplace.emit({ latitude: +q.lat.toFixed(6), longitude: +q.lng.toFixed(6) });
  }
}

function icone(numero: number, rang: number): L.DivIcon {
  const centre = numero
    ? `<text x="24" y="31" text-anchor="middle">${numero}</text>`
    : '<path d="M24 14v20M14 24h20" stroke="#fff" stroke-width="6"/>';
  return L.divIcon({
    className: 'repere',
    iconSize: [48, 68],
    iconAnchor: [24, 66],
    html: `<svg viewBox="0 0 48 68" style="animation-delay:${Math.min(rang, 8) * 0.12}s"><path d="M24 66c-9-15-22-24-22-42a22 22 0 0 1 44 0c0 18-13 27-22 42z" fill="#0077B6" stroke="#fff" stroke-width="3"/>${centre}</svg>`,
  });
}
