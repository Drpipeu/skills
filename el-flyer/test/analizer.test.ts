import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analizar, FUENTES, type Punto, type Viaje } from '../src/lib/analizer';
import { hoy } from '../src/lib/fechas';

const HOY = '2026-12-28';

const hotel = {
  nombre: 'Hyatt Ziva Cap Cana',
  enlace: 'https://goldstarstandardstay.online/hotel/abc-hyatt-ziva-cap-cana',
  precioPorNoche: 260,
  servicios: ['Todo incluido', 'Traslado al aeropuerto'],
};

const viajeCompleto: Viaje = {
  destino: 'Punta Cana',
  pais: 'República Dominicana',
  noches: 3,
  adultos: 2,
  hotel,
  vueloPorPersona: 480,
  comidaPorDia: 35,
  transportePorDia: 12,
};

const punto = (puntos: Punto[], titulo: string) => puntos.find((p) => p.titulo === titulo);

test('costos: suma aparte lo que es real y lo que es estimación', () => {
  const a = analizar(viajeCompleto, HOY);

  // Hotel 260 x 3 noches + vuelo 480 x 2 viajeros.
  assert.equal(a.total.real, 780 + 960);
  // Comida y transporte local: 35 + 12 por persona y día, 2 viajeros, 3 noches.
  assert.equal(a.total.estimado, (35 + 12) * 2 * 3);

  const hotelPunto = punto(a.costos, 'Hotel')!;
  assert.equal(hotelPunto.nivel, 'real');
  assert.match(hotelPunto.detalle, /USD 780/);

  const vueloPunto = punto(a.costos, 'Vuelos')!;
  assert.equal(vueloPunto.nivel, 'real');
  assert.match(vueloPunto.detalle, /USD 960/);
  assert.match(vueloPunto.detalle, /aerolínea/);

  const comidaPunto = punto(a.costos, 'Alimentación')!;
  assert.equal(comidaPunto.nivel, 'estimado');
  assert.match(comidaPunto.detalle, /USD 210/);
  assert.match(comidaPunto.detalle, /no una tarifa oficial/);
});

test('costos: sin precio del hotel ni de la aerolínea no inventa montos', () => {
  const a = analizar({ destino: 'Cartagena', pais: 'Colombia', noches: 2, adultos: 1 }, HOY);

  assert.equal(a.total.real, 0);
  assert.equal(a.total.estimado, 0);
  for (const p of a.costos) {
    assert.equal(p.nivel, 'sin_dato', p.titulo);
    assert.doesNotMatch(p.detalle, /USD/, p.titulo);
  }
});

test('costos: un precio en cero o negativo se trata como dato faltante', () => {
  const a = analizar(
    { ...viajeCompleto, hotel: { ...hotel, precioPorNoche: 0 }, vueloPorPersona: -10, comidaPorDia: 0 },
    HOY,
  );
  assert.equal(a.total.real, 0);
  assert.equal(punto(a.costos, 'Hotel')!.nivel, 'sin_dato');
  assert.equal(punto(a.costos, 'Vuelos')!.nivel, 'sin_dato');
  assert.equal(punto(a.costos, 'Alimentación')!.nivel, 'sin_dato');
});

test('transporte: el traslado sale de lo que publica el hotel y enlaza su ficha', () => {
  const a = analizar(viajeCompleto, HOY);
  const traslado = punto(a.transporte, 'Del aeropuerto al hotel')!;

  assert.equal(traslado.nivel, 'real');
  assert.equal(traslado.fuente?.url, hotel.enlace);
  assert.equal(traslado.fuente?.consultado, HOY);

  const local = punto(a.transporte, 'Transporte en el destino')!;
  assert.equal(local.nivel, 'estimado');
  assert.match(local.detalle, /USD 72/);
});

test('transporte: un hotel que no publica traslado queda como dato faltante', () => {
  const a = analizar(
    { ...viajeCompleto, hotel: { ...hotel, servicios: ['Todo incluido'] }, transportePorDia: null },
    HOY,
  );
  assert.equal(punto(a.transporte, 'Del aeropuerto al hotel')!.nivel, 'sin_dato');
  assert.equal(punto(a.transporte, 'Transporte en el destino')!.nivel, 'sin_dato');
  assert.equal(a.total.estimado, (35 * 2 * 3));
});

test('salud: todos los datos vienen de fuentes oficiales con su fecha', () => {
  const a = analizar(viajeCompleto, HOY);
  const oficiales: string[] = [FUENTES.iata.url, FUENTES.cdc.url, FUENTES.oms.url, FUENTES.cancilleria.url];

  assert.equal(a.salud.length, oficiales.length);
  for (const p of a.salud) {
    assert.equal(p.nivel, 'oficial', p.titulo);
    assert.ok(p.fuente, `${p.titulo} sin fuente`);
    assert.ok(oficiales.includes(p.fuente!.url), `${p.titulo} con fuente inesperada: ${p.fuente!.url}`);
    assert.equal(p.fuente!.consultado, HOY);
  }
  assert.ok(a.salud.some((p) => p.fuente!.url === FUENTES.cdc.url));
  assert.ok(a.salud.some((p) => p.fuente!.url === FUENTES.oms.url));
});

test('salud: avisa que no reemplaza la consulta médica', () => {
  const a = analizar(viajeCompleto, HOY);
  assert.ok(a.avisos.some((t) => /no reemplaza la consulta con un médico/.test(t)));
  assert.ok(a.avisos.some((t) => /no son tarifas oficiales/.test(t)));
});

test('integración: niños, noches y viajeros se aplican a todos los cálculos', () => {
  const a = analizar(
    { ...viajeCompleto, adultos: 2, ninos: 1, noches: 2, hotel: { ...hotel, precioPorNoche: 100 } },
    HOY,
  );

  assert.equal(a.viajeros, 3);
  assert.equal(a.noches, 2);
  assert.equal(a.total.real, 100 * 2 + 480 * 3);
  assert.equal(a.total.estimado, (35 + 12) * 3 * 2);
  assert.match(punto(a.costos, 'Vuelos')!.detalle, /3 viajeros/);
  assert.match(punto(a.transporte, 'Transporte en el destino')!.detalle, /USD 72/);
});

test('costos: una tarifa publicada conserva su fuente y sin fechas no se declara ausente', () => {
  const conFechas = analizar(viajeCompleto, HOY);
  assert.equal(punto(conFechas.costos, 'Hotel')!.fuente?.url, hotel.enlace);
  assert.equal(punto(conFechas.costos, 'Hotel')!.fuente?.consultado, HOY);

  const sinFechas = analizar({ ...viajeCompleto, noches: 0 }, HOY);
  assert.match(punto(sinFechas.costos, 'Hotel')!.detalle, /Elige las fechas/);
  assert.doesNotMatch(punto(sinFechas.costos, 'Hotel')!.detalle, /no ha compartido/);
});

test('integración: alimentación y transporte usan el mismo número entero de viajeros', () => {
  const a = analizar({ ...viajeCompleto, adultos: 2.7, ninos: 1.5, noches: 2 }, HOY);
  assert.equal(a.viajeros, 3);
  assert.equal(a.total.estimado, (35 + 12) * 3 * 2);
});

test('estimaciones: conserva centavos tanto en los importes diarios como en los totales', () => {
  const a = analizar({ ...viajeCompleto, adultos: 1, noches: 2, comidaPorDia: 12.5, transportePorDia: 10.25 }, HOY);
  assert.match(punto(a.costos, 'Alimentación')!.detalle, /USD 12,50 por persona/);
  assert.match(punto(a.transporte, 'Transporte en el destino')!.detalle, /USD 20,50 para el viaje/);
  assert.match(punto(a.transporte, 'Transporte en el destino')!.detalle, /USD 10,25 por persona/);
  assert.equal(a.total.estimado, 45.5);
});

test('sin contexto: no atribuye el origen ni la ausencia de tarifas a la aerolínea', () => {
  const a = analizar({ destino: 'Punta Cana', pais: 'República Dominicana', noches: 2, adultos: 1 }, HOY);
  assert.doesNotMatch(a.salud[0].detalle, /desde Colombia/);
  assert.doesNotMatch(punto(a.costos, 'Vuelos')!.detalle, /No hay precio real de la aerolínea/);
});

test('fuentes: sin fecha indicada, consultado es la fecha local del momento del análisis', () => {
  const a = analizar(viajeCompleto);
  assert.equal(punto(a.costos, 'Hotel')!.fuente?.consultado, hoy());
  assert.ok(a.salud.every((p) => p.fuente?.consultado === hoy()));
});

test('integración: la fecha de consulta de las fuentes se puede fijar', () => {
  const a = analizar(viajeCompleto, '2027-01-15');
  assert.ok(a.salud.every((p) => p.fuente?.consultado === '2027-01-15'));
  assert.ok(punto(a.transporte, 'Del aeropuerto al hotel')!.fuente?.consultado === '2027-01-15');
});
