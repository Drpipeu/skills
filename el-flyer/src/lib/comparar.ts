import type { Pedido } from './consulta';

/** Forma en que responde la función `duffel-precios` del sitio. */
export type Segmento = { sale: string; llega: string; desde: string; hasta: string; vuelo?: string };
export type TramoOferta = { escalas: number; duracion_min?: number; segmentos: Segmento[] };
export type Oferta = { total: number; moneda: string; aerolinea: string; tramos: TramoOferta[] };
export type Opcion = { pedido: Pedido; oferta: Oferta };

const directoEnFecha = (t: TramoOferta | undefined, fecha: string) =>
  !!t && t.escalas === 0 && t.segmentos?.length === 1 && String(t.segmentos[0].sale).slice(0, 10) === fecha;

/** Solo vuelos directos, con precio real y en las fechas pedidas. */
export function esValida(o: Oferta, p: Pedido) {
  if (!(Number.isFinite(o?.total) && o.total > 0 && o.moneda)) return false;
  if (o.tramos?.length !== (p.regreso ? 2 : 1)) return false;
  return directoEnFecha(o.tramos[0], p.ida) && (!p.regreso || directoEnFecha(o.tramos[1], p.regreso));
}

const MINIMO_PARA_JUZGAR = 5;
const FRACCION_SOSPECHOSA = 0.4;

function mediana(n: number[]) {
  const s = [...n].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Ordena por precio las ofertas de una misma ruta y aparta las sospechosas:
 * con al menos cinco ofertas, las que cuestan menos del 40 % de la mediana.
 */
export function clasificar(opciones: Opcion[]) {
  const enRegla = opciones.filter((o) => esValida(o.oferta, o.pedido));
  const validas = enRegla
    .filter((o) => o.oferta.moneda === enRegla[0].oferta.moneda)
    .sort((a, b) => a.oferta.total - b.oferta.total);
  if (validas.length < MINIMO_PARA_JUZGAR) return { buenas: validas, sospechosas: [] as Opcion[] };
  const limite = mediana(validas.map((o) => o.oferta.total)) * FRACCION_SOSPECHOSA;
  return {
    buenas: validas.filter((o) => o.oferta.total >= limite),
    sospechosas: validas.filter((o) => o.oferta.total < limite),
  };
}

export function dinero(total: number, moneda: string) {
  const entero = String(Math.round(total)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${moneda} ${entero}`;
}
export const duracion = (min: number) => `${Math.floor(min / 60)}\u00a0h${min % 60 ? `\u00a0${min % 60}\u00a0min` : ''}`;
