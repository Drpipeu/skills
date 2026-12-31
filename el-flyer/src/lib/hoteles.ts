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
  gallery?: { url?: string; area?: string; caption?: string; credit?: string }[] | null;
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

/** Foto que el hotel publica en su ficha del sitio, con el crédito que él declara. */
export type Foto = { url: string; area: string; caption: string; credito: string };

/** Ficha completa del hotel: lo de la lista más descripción y fotos. */
export type Ficha = Hotel & { descripcion: string; fotos: Foto[] };

const sinAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = (s: string) => sinAcento(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Ficha del hotel en el sitio existente, con la misma dirección que usa el sitio. */
export const ficha = (id: string, nombre: string) => `${SITIO}/hotel/${id}-${slug(nombre)}`;

const numero = (n: unknown) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n) : null);

/** Un hotel que el sitio muestra al público: ni oculto ni del nivel Meridian. */
const publico = (h: Crudo) => h?.api_visible !== false && h?.tier !== 'Meridian' && !!h?.name;

function aHotel(h: Crudo): Hotel {
  return {
    id: String(h.id ?? ''),
    nombre: h.name!,
    lugar: h.location ?? '',
    rating: numero(h.rating),
    precio: numero(h.price_per_night),
    foto: h.image ? String(h.image) : null,
    resumen: (h.description ?? '').split('\n')[0].slice(0, 140),
    enlace: ficha(String(h.id ?? ''), h.name!),
  };
}

/** Deja solo los hoteles cinco estrellas que el sitio muestra al público, del más económico al más caro. */
export function cincoEstrellas(crudos: Crudo[]): Hotel[] {
  return crudos
    .filter(publico)
    .map(aHotel)
    .sort((a, b) => (a.precio ?? Infinity) - (b.precio ?? Infinity) || (b.rating ?? 0) - (a.rating ?? 0));
}

/** Ficha completa, o null si el hotel no se puede mostrar. Nunca agrega fotos ni textos que el hotel no haya publicado. */
export function fichaDe(h: Crudo): Ficha | null {
  if (!publico(h)) return null;
  const fotos = (h.gallery ?? []).flatMap((g) =>
    g?.url ? [{ url: String(g.url), area: g.area ?? '', caption: g.caption ?? '', credito: g.credit ?? '' }] : [],
  );
  return { ...aHotel(h), descripcion: (h.description ?? '').trim(), fotos };
}

/** Lo que el hotel dice de sí mismo, sin agregar nada: solo aparecen los servicios que él menciona. */
const SERVICIOS: [string, RegExp][] = [
  ['Piscina', /piscina|pool/i],
  ['Playa', /playa|beach/i],
  ['Spa', /(^|[^a-zñ])spa($|[^a-zñ])/i],
  ['Gimnasio', /gimnasio/i],
  ['Jacuzzi', /jacuzzi/i],
  ['Restaurante', /restaurante/i],
  ['Bar', /\bbar\b/i],
  ['Desayuno', /desayuno/i],
  ['Wifi', /wi-?fi|internet/i],
  ['Parqueadero', /parqueadero|estacionamiento|parking/i],
  ['Cocina equipada', /cocina/i],
  ['Aire acondicionado', /aire acondicionado/i],
  ['Concierge', /concierge/i],
  ['Traslado al aeropuerto', /aeropuerto|traslado/i],
  ['Todo incluido', /todo incluido|all inclusive/i],
  ['Ideal para familias', /familia|family|niñ|kids/i],
  ['Solo adultos', /solo adultos|adults only/i],
  ['Golf', /golf/i],
  ['Casino', /casino/i],
  ['Admite mascotas', /mascota/i],
  ['Lavandería', /lavander/i],
  ['Salas de eventos', /eventos|reuniones|negocios/i],
];

export function serviciosDe(texto: string): string[] {
  return SERVICIOS.filter(([, patron]) => patron.test(texto)).map(([nombre]) => nombre);
}

/** Los servicios salen de la descripción y de los pies de foto del propio hotel. */
export const serviciosDelHotel = (f: Ficha) =>
  serviciosDe([f.descripcion, ...f.fotos.map((p) => `${p.area} ${p.caption}`)].join(' '));

export async function fichaHotel(id: string): Promise<Ficha> {
  let r: Response;
  try {
    r = await fetch(`${SITIO}/api/apps/${APP_ID}/entities/Hotel/${encodeURIComponent(id)}`, {
      headers: { 'X-App-Id': APP_ID },
    });
  } catch {
    throw new Error('Sin conexión. Revisa tu red e intenta de nuevo.');
  }
  if (!r.ok) throw new Error('No encontramos este hotel. Puede que ya no esté publicado.');
  const f = fichaDe((await r.json().catch(() => ({}))) as Crudo);
  if (!f) throw new Error('Este hotel no está publicado en la app.');
  return f;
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
