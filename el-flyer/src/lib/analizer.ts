import { dinero } from './comparar';
import { hoy } from './fechas';

/** De dónde sale cada dato: lo que publica el hotel o la aerolínea, una estimación, una fuente oficial o nada. */
export type Nivel = 'real' | 'estimado' | 'oficial' | 'sin_dato';

/** Enlace de referencia. `consultado` es la fecha local del día en que se ejecuta el análisis, no acredita una consulta en vivo. */
export type Fuente = { titulo: string; url: string; consultado: string };

export type Punto = { titulo: string; detalle: string; nivel: Nivel; fuente?: Fuente };

/** Hotel que el viajero ya eligió en la app. */
export type HotelDelViaje = {
  nombre: string;
  enlace: string;
  precioPorNoche: number | null;
  servicios?: string[];
};

/** Lo que el viajero ya sabe del viaje. Lo que no venga aquí no se inventa: queda como dato faltante. */
export type Viaje = {
  destino: string;
  pais: string;
  noches: number;
  adultos: number;
  ninos?: number;
  hotel?: HotelDelViaje | null;
  /** Precio real por persona que dio la aerolínea, si se consultó. */
  vueloPorPersona?: number | null;
  /** Estimación del propio viajero por persona y día. */
  comidaPorDia?: number | null;
  transportePorDia?: number | null;
};

export type Analisis = {
  destino: string;
  viajeros: number;
  noches: number;
  costos: Punto[];
  transporte: Punto[];
  salud: Punto[];
  /** Solo lo que tiene precio real y lo que el viajero estimó, por separado. */
  total: { real: number; estimado: number };
  avisos: string[];
};

export const FUENTES = {
  iata: { titulo: 'IATA Travel Centre: requisitos de entrada y salud', url: 'https://www.iatatravelcentre.com/' },
  cdc: { titulo: 'CDC: salud para viajeros', url: 'https://wwwnc.cdc.gov/travel' },
  oms: { titulo: 'OMS: consejos para viajeros', url: 'https://www.who.int/travel-advice' },
  cancilleria: { titulo: 'Cancillería de Colombia: viajes al exterior', url: 'https://www.cancilleria.gov.co/' },
} as const;

const fuente = (f: { titulo: string; url: string }, consultado: string): Fuente => ({ ...f, consultado });
/** Un precio solo cuenta si es un número positivo; si no, el dato falta. */
const monto = (v: unknown) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);
const USD = 'USD';

/** Conserva los centavos para que el importe diario concuerde con el subtotal. */
export function dolares(total: number) {
  const [entero, centavos] = total.toFixed(2).split('.');
  return `${dinero(Number(entero), USD)}${centavos && centavos !== '00' ? `,${centavos}` : ''}`;
}

function costos(v: Viaje, viajeros: number, consultado: string): { puntos: Punto[]; real: number; estimado: number } {
  const puntos: Punto[] = [];
  let real = 0;
  let estimado = 0;

  const porNoche = monto(v.hotel?.precioPorNoche);
  if (porNoche && v.noches > 0) {
    const total = porNoche * v.noches;
    real += total;
    puntos.push({
      titulo: 'Hotel',
      detalle: `${dolares(total)} por ${v.noches} ${v.noches === 1 ? 'noche' : 'noches'} en ${v.hotel?.nombre ?? 'el hotel'} (${dolares(porNoche)} por noche). Es la tarifa que publica el hotel y se paga directamente a él.`,
      nivel: 'real',
      ...(v.hotel ? { fuente: fuente({ titulo: `${v.hotel.nombre}: tarifa publicada`, url: v.hotel.enlace }, consultado) } : {}),
    });
  } else {
    puntos.push({
      titulo: 'Hotel',
      detalle: porNoche
        ? 'Elige las fechas de entrada y salida para calcular el alojamiento con la tarifa publicada. La disponibilidad y el precio final se confirman al reservar.'
        : 'El hotel no ha compartido su tarifa, así que no calculamos este costo. Pídela al reservar.',
      nivel: 'sin_dato',
      ...(v.hotel ? { fuente: fuente({ titulo: `${v.hotel.nombre}: ficha del hotel`, url: v.hotel.enlace }, consultado) } : {}),
    });
  }

  const vuelo = monto(v.vueloPorPersona);
  if (vuelo) {
    const total = vuelo * viajeros;
    real += total;
    puntos.push({
      titulo: 'Vuelos',
      detalle: `${dolares(total)} para ${viajeros} ${viajeros === 1 ? 'viajero' : 'viajeros'} (${dolares(vuelo)} por persona). Es el precio que dio la aerolínea al momento de la consulta y el tiquete se compra con ella.`,
      nivel: 'real',
    });
  } else {
    puntos.push({
      titulo: 'Vuelos',
      detalle: 'No se ha incorporado un precio de vuelo a este análisis. Consulta las opciones de vuelo y confirma la tarifa en el sitio de la aerolínea.',
      nivel: 'sin_dato',
    });
  }

  const comida = monto(v.comidaPorDia);
  if (comida && v.noches > 0) {
    const total = comida * viajeros * v.noches;
    estimado += total;
    puntos.push({
      titulo: 'Alimentación',
      detalle: `${dolares(total)} para el viaje, con ${dolares(comida)} por persona y día. Es una estimación, no una tarifa oficial: depende de dónde comas.`,
      nivel: 'estimado',
    });
  } else {
    puntos.push({
      titulo: 'Alimentación',
      detalle: comida
        ? 'Elige las fechas de entrada y salida para aplicar tu estimación de alimentación.'
        : 'Sin estimación de alimentación. Puedes escribir la tuya por persona y día para incluirla en el total.',
      nivel: 'sin_dato',
    });
  }

  return { puntos, real, estimado };
}

function transporte(v: Viaje, consultado: string, viajeros: number): { puntos: Punto[]; estimado: number } {
  const puntos: Punto[] = [];
  const traslado = (v.hotel?.servicios ?? []).includes('Traslado al aeropuerto');

  puntos.push(
    traslado
      ? {
          titulo: 'Del aeropuerto al hotel',
          detalle: `La información de ${v.hotel?.nombre ?? 'el hotel'} menciona el aeropuerto o traslados. Confirma con el hotel si ofrece transporte, su horario y su costo.`,
          nivel: 'real',
          ...(v.hotel ? { fuente: fuente({ titulo: `${v.hotel.nombre}: traslado`, url: v.hotel.enlace }, consultado) } : {}),
        }
      : {
          titulo: 'Del aeropuerto al hotel',
          detalle: `${v.hotel?.nombre ?? 'El hotel'} no publica traslado. Pregúntale al hotel por el transporte oficial desde el aeropuerto y su tarifa.`,
          nivel: 'sin_dato',
          ...(v.hotel ? { fuente: fuente({ titulo: `${v.hotel.nombre}: ficha del hotel`, url: v.hotel.enlace }, consultado) } : {}),
        },
  );

  const diario = monto(v.transportePorDia);
  if (diario && v.noches > 0) {
    const total = diario * viajeros * v.noches;
    puntos.push({
      titulo: 'Transporte en el destino',
      detalle: `${dolares(total)} para el viaje, con ${dolares(diario)} por persona y día. Es una estimación, no una tarifa oficial.`,
      nivel: 'estimado',
    });
    return { puntos, estimado: total };
  }

  puntos.push({
    titulo: 'Transporte en el destino',
    detalle: diario
      ? 'Elige las fechas de entrada y salida para aplicar tu estimación de transporte local.'
      : 'Sin estimación de transporte local. Puedes escribir la tuya por persona y día para incluirla en el total.',
    nivel: 'sin_dato',
  });
  return { puntos, estimado: 0 };
}

function salud(v: Viaje, consultado: string): Punto[] {
  return [
    {
      titulo: 'Documentos y requisitos de entrada',
      detalle: `Revisa antes de comprar el tiquete la visa, la vigencia del pasaporte y los certificados que pide ${v.pais || 'tu destino'} para entrar, según tu nacionalidad y punto de salida.`,
      nivel: 'oficial',
      fuente: fuente(FUENTES.iata, consultado),
    },
    {
      titulo: 'Vacunas y salud para el destino',
      detalle: `Consulta las vacunas recomendadas para ${v.destino} y hazlo con 4 a 6 semanas de anticipación.`,
      nivel: 'oficial',
      fuente: fuente(FUENTES.cdc, consultado),
    },
    {
      titulo: 'Avisos sanitarios internacionales',
      detalle: 'Revisa los avisos de salud vigentes para el destino y las zonas con riesgo de fiebre amarilla, malaria o dengue.',
      nivel: 'oficial',
      fuente: fuente(FUENTES.oms, consultado),
    },
    {
      titulo: 'Trámites para viajeros colombianos',
      detalle: 'Si viajas con pasaporte colombiano, consulta los requisitos y recomendaciones oficiales que publica la Cancillería para viajar al exterior.',
      nivel: 'oficial',
      fuente: fuente(FUENTES.cancilleria, consultado),
    },
  ];
}

/**
 * Explica el viaje con lo que el hotel y la aerolínea publican, más las estimaciones del viajero.
 * Nunca completa un precio que no exista: eso queda como dato faltante.
 */
export function analizar(v: Viaje, consultado = hoy()): Analisis {
  const viajeros = Math.max(1, Math.trunc(v.adultos) + Math.max(0, Math.trunc(v.ninos ?? 0)));
  const noches = Math.max(0, Math.trunc(v.noches));
  const viaje: Viaje = { ...v, noches, adultos: Math.max(1, Math.trunc(v.adultos)) };
  const dineroDelViaje = costos(viaje, viajeros, consultado);
  const movilidad = transporte(viaje, consultado, viajeros);

  return {
    destino: v.destino,
    viajeros,
    noches,
    costos: dineroDelViaje.puntos,
    transporte: movilidad.puntos,
    salud: salud(v, consultado),
    total: { real: dineroDelViaje.real, estimado: dineroDelViaje.estimado + movilidad.estimado },
    avisos: [
      'La información de salud del Analizer es orientativa y no reemplaza la consulta con un médico o un centro de vacunación.',
      'Los datos marcados como estimación los calculamos con los valores que escribiste; no son tarifas oficiales.',
      'Confirma precios, disponibilidad y requisitos en el sitio oficial del hotel, de la aerolínea y de las autoridades.',
    ],
  };
}
