import { noches } from './fechas';
import type { Ficha } from './hoteles';
import { type Huesped, huespedLimpio } from './huesped';

/**
 * Contrato de reserva del sitio de Goldstar: los mismos campos que su ficha del
 * hotel envía a la función `crear-reserva-hotel`. Los nombres van tal cual los
 * espera el sitio, sin traducirlos.
 */
export type ContratoReserva = {
  hotel_id: string;
  hotel_name: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  check_in: string;
  check_out: string;
  pax: number;
};

/** El sitio no acepta estadías de más de 60 noches. */
export const NOCHES_MAXIMAS = 60;

export type Estancia = { ida: string; regreso: string };

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Noches que el sitio aceptaría, o 0 si las fechas todavía no sirven para reservar. */
export function nochesReservables({ ida, regreso }: Estancia): number {
  if (!FECHA.test(ida) || !FECHA.test(regreso)) return 0;
  const n = noches(ida, regreso);
  return n > 0 && n <= NOCHES_MAXIMAS ? n : 0;
}

/** Viajeros de la reserva; el sitio reserva para uno como mínimo. */
export function paxDe(adultos?: string | number): number {
  const n = Math.trunc(Number(adultos));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/**
 * Arma lo que el hotel necesita para la reserva con los datos ya validados del
 * huésped. Devuelve null cuando faltan fechas que el sitio acepte: en ese caso
 * la ficha se abre sin datos.
 */
export function contratoReserva(
  hotel: Pick<Ficha, 'id' | 'nombre'>,
  estancia: Estancia,
  huesped: Huesped,
  adultos?: string | number,
): ContratoReserva | null {
  if (!nochesReservables(estancia)) return null;
  return {
    hotel_id: hotel.id,
    hotel_name: hotel.nombre,
    client_name: huesped.nombre,
    client_email: huesped.correo,
    client_phone: huesped.telefono,
    check_in: estancia.ida,
    check_out: estancia.regreso,
    pax: paxDe(adultos),
  };
}

/** Lo que puede llegar en la dirección de la ficha del hotel. */
export type ParametrosDeReserva = {
  check_in?: string;
  check_out?: string;
  pax?: string;
  client_name?: string;
  client_email?: string;
  client_phone?: string;
};

/**
 * Lee la reserva que viene en la dirección para no pedirla otra vez. Las fechas
 * que el sitio no aceptaría se descartan; los datos del huésped se limpian y se
 * validan al confirmar, como si los hubiera escrito a mano.
 */
export function reservaDeUrl(p: ParametrosDeReserva): { estancia: Estancia; huesped: Huesped } {
  const estancia = { ida: p.check_in ?? '', regreso: p.check_out ?? '' };
  return {
    estancia: nochesReservables(estancia) ? estancia : { ida: '', regreso: '' },
    huesped: huespedLimpio({
      nombre: p.client_name ?? '',
      correo: p.client_email ?? '',
      telefono: p.client_phone ?? '',
      documento: '',
    }),
  };
}

/**
 * Enlace a la ficha del hotel con la reserva en la dirección. Hoy la ficha del
 * sitio no lee estos parámetros, así que el huésped los vuelve a escribir; el
 * enlace ya viaja con el contrato para cuando el sitio los reciba.
 *
 * El documento no viaja: el sitio no lo pide y no hace parte del contrato.
 */
export function enlaceReserva(enlace: string, contrato: ContratoReserva | null): string {
  if (!contrato) return enlace;
  const datos = Object.entries(contrato)
    .filter(([, valor]) => valor !== '' && valor != null)
    .map(([campo, valor]) => `${campo}=${encodeURIComponent(String(valor))}`)
    .join('&');
  return `${enlace}${enlace.includes('?') ? '&' : '?'}${datos}`;
}
