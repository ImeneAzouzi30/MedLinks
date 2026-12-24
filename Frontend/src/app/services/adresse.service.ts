import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Position {
  latitude: number;
  longitude: number;
}

export interface AdresseTrouvee {
  adresse: string;
  ville: string;
}

export interface LieuTrouve extends Position {
  libelle: string;
}

interface Reponse {
  address?: Partial<Record<
    'house_number' | 'road' | 'pedestrian' | 'neighbourhood' | 'suburb' | 'postcode' | 'city' | 'town' | 'village' | 'municipality' | 'county', string>>;
}

/** Relie un point de la carte et une adresse, avec Nominatim (OpenStreetMap). */
@Injectable({ providedIn: 'root' })
export class AdresseService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.adressesUrl;

  /** Adresse la plus proche d'un point, ou `undefined` si rien n'est connu à cet endroit. */
  depuisPosition(p: Position): Observable<AdresseTrouvee | undefined> {
    return this.http
      .get<Reponse>(`${this.url}/reverse`, {
        params: { format: 'jsonv2', lat: p.latitude, lon: p.longitude, zoom: 18, 'accept-language': 'fr' },
      })
      .pipe(map(({ address: a }) => {
        const rue = a?.road ?? a?.pedestrian ?? a?.neighbourhood ?? a?.suburb;
        const ville = a?.city ?? a?.town ?? a?.village ?? a?.municipality ?? a?.county;
        if (!a || !rue || !ville) return undefined;
        const numero = a.house_number && a.road ? `${a.house_number} ` : '';
        return { adresse: numero + rue + (a.postcode ? `, ${a.postcode}` : ''), ville };
      }));
  }

  /**
   * Rues de Tunisie qui portent ce nom, une par code postal.
   * Le numéro est ignoré : peu de numéros sont connus, et ils mèneraient à une autre ville.
   */
  chercher(adresse: string, ville: string): Observable<LieuTrouve[]> {
    const rue = adresse.trim().replace(/^(n°\s*)?\d+\s*((bis|ter)\b)?[\s,]*/i, '');
    return this.http
      .get<(Reponse & { lat: string; lon: string; name: string })[]>(`${this.url}/search`, {
        params: {
          format: 'jsonv2', addressdetails: 1, limit: 15, countrycodes: 'tn', 'accept-language': 'fr',
          q: `${rue}, ${ville.trim()}`,
        },
      })
      .pipe(map((liste) => {
        const lieux = new Map<string, LieuTrouve>();
        for (const { lat, lon, name, address: a } of liste) {
          const libelle = [a?.road ?? name, a?.suburb, a?.postcode, a?.city ?? a?.town ?? a?.village].filter(Boolean).join(', ');
          const cle = a?.postcode ?? libelle;
          if (!lieux.has(cle)) lieux.set(cle, { libelle, latitude: +(+lat).toFixed(6), longitude: +(+lon).toFixed(6) });
        }
        return [...lieux.values()].slice(0, 8);
      }));
  }
}
