import { sumar } from './fechas';
import { rutaDirecta } from './red';

export type Tramo = { origen: string; destino: string; fecha: string };
export type Consulta = {
  modo: 'regreso' | 'ida' | 'ciudades';
  origen: string;
  destinos: string[];
  ida: string;
  regreso: string;
  margen: number;
  adultos: number;
  tramos: Tramo[];
};
/** Una pregunta a las aerolíneas: una ruta en unas fechas. */
export type Pedido = { origen: string; destino: string; ida: string; regreso: string | null; adultos: number };

export const MAX_DESTINOS = 3;
export const MAX_TRAMOS = 5;
export const MAX_MARGEN = 3;

export const CONSULTA_VACIA: Consulta = {
  modo: 'regreso', origen: '', destinos: [], ida: '', regreso: '', margen: 0, adultos: 1,
  tramos: [{ origen: '', destino: '', fecha: '' }, { origen: '', destino: '', fecha: '' }],
};

/** Qué falta para buscar, o null si la consulta está completa. */
export function falta(c: Consulta, hoy: string): string | null {
  if (c.modo === 'ciudades') {
    for (const [i, t] of c.tramos.entries()) {
      if (!t.origen || !t.destino) return `Elige las ciudades del vuelo ${i + 1}.`;
      if (!rutaDirecta(t.origen, t.destino)) return `El vuelo ${i + 1} no tiene ruta directa.`;
      if (!t.fecha) return `Elige la fecha del vuelo ${i + 1}.`;
      if (t.fecha < hoy) return `La fecha del vuelo ${i + 1} ya pasó.`;
      if (i > 0 && t.fecha < c.tramos[i - 1].fecha) return `El vuelo ${i + 1} no puede salir antes que el anterior.`;
    }
    return null;
  }
  if (!c.origen) return 'Elige la ciudad de origen.';
  if (!c.destinos.length) return 'Elige al menos un destino.';
  if (c.destinos.some((d) => !rutaDirecta(c.origen, d))) return 'Ese destino no tiene vuelo directo desde el origen.';
  if (!c.ida) return 'Elige las fechas del viaje.';
  if (c.ida < hoy) return 'La fecha de ida ya pasó.';
  if (c.modo === 'regreso' && !(c.regreso > c.ida)) return 'Elige la fecha de regreso.';
  return null;
}

/** Las fechas pedidas van primero, para que respondan antes que las cercanas. */
export function pedidos(c: Consulta, hoy: string): Pedido[] {
  if (c.modo === 'ciudades')
    return c.tramos.map((t) => ({ origen: t.origen, destino: t.destino, ida: t.fecha, regreso: null, adultos: c.adultos }));
  const saltos = [0];
  for (let i = 1; i <= Math.min(c.margen, MAX_MARGEN); i++) saltos.push(-i, i);
  return saltos
    .filter((s) => sumar(c.ida, s) >= hoy)
    .flatMap((s) =>
      c.destinos.slice(0, MAX_DESTINOS).map((destino) => ({
        origen: c.origen,
        destino,
        ida: sumar(c.ida, s),
        regreso: c.modo === 'regreso' ? sumar(c.regreso, s) : null,
        adultos: c.adultos,
      })),
    );
}

/** Lee la consulta que viaja en la dirección; null si no se puede usar. */
export function leerConsulta(texto: unknown, hoy: string): Consulta | null {
  try {
    const c = { ...CONSULTA_VACIA, ...JSON.parse(String(texto)) } as Consulta;
    c.adultos = Math.min(6, Math.max(1, Math.floor(Number(c.adultos)) || 1));
    return falta(c, hoy) ? null : c;
  } catch {
    return null;
  }
}
