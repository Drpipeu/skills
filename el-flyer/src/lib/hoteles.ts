import { SITIO } from '../datos/enlaces';
import { sinTildes } from './red';

// Identificador público del sitio existente. No es una clave.
const APP_ID = '6a67f27f7d04c2e02070b703';

/** El sitio marca como cinco estrellas Goldstar todo hotel que no está en el nivel Meridian. */
export const CATEGORIA_CINCO = '5 Estrellas GoldStar';

/** Lo que responde la entidad Hotel del sitio. */
type Crudo = {
  id?: string;
  name?: string;
  location?: string;
  rating?: number | null;
  price_per_night?: number | null;
  image?: string;
  description?: string;
  tier?: string;
  api_visible?: boolean;
};

export type Hotel = {
  id: string;
  nombre: string;
  lugar: string;
  rating: number | null;
  precio: number | null;
  foto: string | null;
  resumen: string;
  enlace: string;
};

const sinAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = (s: string) => sinAcento(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Ficha del hotel en el sitio existente, con la misma dirección que usa el sitio. */
export const ficha = (id: string, nombre: string) => `${SITIO}/hotel/${id}-${slug(nombre)}`;

const numero = (n: unknown) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n) : null);

/** Deja solo los hoteles cinco estrellas que el sitio muestra al público, del más económico al más caro. */
export function cincoEstrellas(crudos: Crudo[]): Hotel[] {
  return crudos
    .filter((h) => h?.api_visible !== false && h?.tier !== 'Meridian' && !!h?.name)
    .map((h) => ({
      id: String(h.id ?? ''),
      nombre: h.name!,
      lugar: h.location ?? '',
      rating: numero(h.rating),
      precio: numero(h.price_per_night),
      foto: h.image ? String(h.image) : null,
      resumen: (h.description ?? '').split('\n')[0].slice(0, 140),
      enlace: ficha(String(h.id ?? ''), h.name!),
    }))
    .sort((a, b) => (a.precio ?? Infinity) - (b.precio ?? Infinity) || (b.rating ?? 0) - (a.rating ?? 0));
}

/** Hoteles de una ciudad, comparando el nombre sin tildes. */
export function enCiudad(hoteles: Hotel[], nombreCiudad: string) {
  const buscada = sinTildes(nombreCiudad);
  if (!buscada) return [];
  return hoteles.filter((h) => sinTildes(h.lugar).includes(buscada));
}

let guardados: Promise<Hotel[]> | null = null;

/** Los hoteles del sitio se cargan una sola vez por sesión. */
export function hotelesCinco(): Promise<Hotel[]> {
  if (!guardados) {
    guardados = fetch(`${SITIO}/api/apps/${APP_ID}/entities/Hotel?limit=500`, { headers: { 'X-App-Id': APP_ID } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('respuesta'))))
      .then((d) => cincoEstrellas(Array.isArray(d) ? (d as Crudo[]) : []))
      .catch(() => {
        guardados = null;
        throw new Error('No pudimos cargar los hoteles. Revisa tu conexión e intenta de nuevo.');
      });
  }
  return guardados;
}
