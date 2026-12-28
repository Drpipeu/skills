import { analizar, type Fuente } from './analizer';
import { larga } from './fechas';
import { type Ficha, serviciosDelHotel } from './hoteles';
import { ciudad, CODIGOS, pais } from './red';

export type ContextoHotel = {
  noches: number;
  adultos?: string;
  destino?: string;
  comidaPorDia?: string;
  transportePorDia?: string;
};

/** Presupuesto personal en USD, sin separadores de miles ni valores inventados. */
export function leerEstimacion(texto = ''): number | null {
  const limpio = texto.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(limpio)) return null;
  const valor = Number(limpio.replace(',', '.'));
  return Number.isFinite(valor) && valor > 0 ? valor : null;
}

/** Rótulo de una fuente con la fecha de consulta que trae el análisis, nunca una fecha fija. */
export function fechaConsultada(fuente: Fuente) {
  return `Consultada el ${larga(fuente.consultado)}`;
}

/** Une los datos publicados del hotel y el contexto de búsqueda con el Analizer. */
export function analisisDelHotel(ficha: Ficha, c: ContextoHotel, fecha: string) {
  const codigo = c.destino && CODIGOS.includes(c.destino) ? c.destino : '';
  const adultos = Math.min(6, Math.max(1, Math.floor(Number(c.adultos)) || 1));
  return analizar({
    destino: codigo ? ciudad(codigo) : ficha.lugar.trim() || 'tu destino',
    pais: codigo ? pais(codigo) : '',
    noches: c.noches,
    adultos,
    hotel: {
      nombre: ficha.nombre,
      enlace: ficha.enlace,
      precioPorNoche: ficha.precio,
      servicios: serviciosDelHotel(ficha),
    },
    comidaPorDia: leerEstimacion(c.comidaPorDia),
    transportePorDia: leerEstimacion(c.transportePorDia),
    // No hay un vuelo seleccionado en la ficha: su precio queda sin dato.
  }, fecha);
}
