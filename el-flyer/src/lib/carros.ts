import { corta } from './fechas';

export type Tipo = 'compacto' | 'sedan' | 'suv' | 'van';
export type Transmision = 'automatico' | 'mecanico';

export const TIPOS: { valor: Tipo; titulo: string }[] = [
  { valor: 'compacto', titulo: 'Compacto' },
  { valor: 'sedan', titulo: 'Sedán' },
  { valor: 'suv', titulo: 'SUV' },
  { valor: 'van', titulo: 'Van' },
];

export const TRANSMISIONES: { valor: Transmision; titulo: string }[] = [
  { valor: 'automatico', titulo: 'Automática' },
  { valor: 'mecanico', titulo: 'Mecánica' },
];

export const HORAS = ['08:00', '10:00', '12:00', '16:00', '20:00'];

/** Lo que el huésped pide a la empresa de alquiler. No incluye precio: lo confirma la empresa. */
export type Solicitud = {
  ciudad: string;
  entrega: string;
  devolucion: string;
  horaEntrega: string;
  horaDevolucion: string;
  tipo: Tipo;
  transmision: Transmision;
};

const DIA = 86_400_000;
const momento = (f: string, h: string) => Date.parse(`${f}T${h}:00Z`);

/** Días de alquiler con el día empezado; 0 si la devolución no es después de la entrega. */
export function diasDeAlquiler(s: Pick<Solicitud, 'entrega' | 'devolucion' | 'horaEntrega' | 'horaDevolucion'>) {
  const a = momento(s.entrega, s.horaEntrega);
  const b = momento(s.devolucion, s.horaDevolucion);
  if (!a || !b || b <= a) return 0;
  return Math.ceil((b - a) / DIA);
}

/** Texto que el huésped copia en el sitio o el chat de la empresa de alquiler. */
export function resumenSolicitud(s: Solicitud) {
  const tipo = TIPOS.find((t) => t.valor === s.tipo)?.titulo ?? '';
  const caja = TRANSMISIONES.find((t) => t.valor === s.transmision)?.titulo.toLowerCase() ?? '';
  const dias = diasDeAlquiler(s);
  const cuando = s.entrega === s.devolucion
    ? `el ${corta(s.entrega)} de ${s.horaEntrega} a ${s.horaDevolucion}`
    : `del ${corta(s.entrega)} a las ${s.horaEntrega} al ${corta(s.devolucion)} a las ${s.horaDevolucion}`;
  const tiempo = dias ? `${dias} ${dias === 1 ? 'día' : 'días'} de alquiler.` : '';
  return `${tipo} con caja ${caja} en ${s.ciudad}, ${cuando}. ${tiempo}`.trim();
}
