import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analisisDelHotel, fechaConsultada, leerEstimacion } from '../src/lib/analisisHotel';
import { FUENTES } from '../src/lib/analizer';
import { fichaDe } from '../src/lib/hoteles';

const FECHA = '2026-12-28';
const ficha = fichaDe({
  id: 'prueba',
  name: 'Hotel de prueba',
  location: 'Punta Cana, República Dominicana',
  price_per_night: 100,
  description: 'Traslado al aeropuerto disponible bajo reserva.',
})!;

// Recorre la misma adaptación de datos y el mismo Analizer que usa la vista.
test('ficha y Analizer: conserva hotel, destino, viajeros y fuentes sin inventar un vuelo', () => {
  const a = analisisDelHotel(ficha, { noches: 2, adultos: '3', destino: 'PUJ' }, FECHA);
  assert.equal(a.destino, 'Punta Cana');
  assert.equal(a.viajeros, 3);
  assert.equal(a.total.real, 200);
  assert.equal(a.total.estimado, 0);
  assert.equal(a.costos[0].fuente?.url, ficha.enlace);
  assert.equal(a.costos[1].nivel, 'sin_dato');
  assert.equal(a.transporte[0].nivel, 'real');
  assert.equal(a.transporte[0].fuente?.url, ficha.enlace);
  assert.ok(a.salud.every((p) => p.nivel === 'oficial' && p.fuente?.consultado === FECHA));
  assert.match(a.salud[0].detalle, /República Dominicana/);
});

// El rótulo que ve el viajero se arma con la fecha de consulta de cada fuente, no con un literal.
test('fuentes: IATA, CDC y OMS muestran la fecha de consulta del análisis', () => {
  const diciembre = analisisDelHotel(ficha, { noches: 2, adultos: '2', destino: 'PUJ' }, '2026-12-28');
  const enero = analisisDelHotel(ficha, { noches: 2, adultos: '2', destino: 'PUJ' }, '2027-01-15');
  const rotulos = (a: typeof diciembre) => a.salud.map((p) => p.fuente && fechaConsultada(p.fuente));

  assert.deepEqual(diciembre.salud.map((p) => p.fuente?.url), [
    FUENTES.iata.url, FUENTES.cdc.url, FUENTES.oms.url, FUENTES.cancilleria.url,
  ]);
  assert.deepEqual(rotulos(diciembre), Array(4).fill('Consultada el 28 de diciembre de 2026'));
  assert.deepEqual(rotulos(enero), Array(4).fill('Consultada el 15 de enero de 2027'));
});

test('ficha y Analizer: cambia subtotales con las noches y los presupuestos personales', () => {
  const c = { noches: 2, adultos: '3', destino: 'PUJ', comidaPorDia: '10', transportePorDia: '10' };
  const a = analisisDelHotel(ficha, c, FECHA);
  assert.equal(a.total.estimado, 120);
  assert.equal(a.costos[2].nivel, 'estimado');
  assert.equal(a.transporte[1].nivel, 'estimado');
  const nuevasFechas = analisisDelHotel(ficha, { ...c, noches: 3 }, FECHA);
  assert.equal(nuevasFechas.total.real, 300);
  assert.equal(nuevasFechas.total.estimado, 180);
});

// El subtotal de estimaciones es (comida + transporte) por viajero y por noche: con 20 USD
// por persona y día da 120 y con 23 da 138, sin días ni viajeros de más.
//
// Desglose de los 138 USD, para no tener que rehacerlo al tocar la fórmula:
//   comida     12 USD x 3 viajeros x 2 noches = 72 USD
//   transporte 11 USD x 3 viajeros x 2 noches = 66 USD
//                                               ------
//                                               138 USD
// Los 23 USD por persona y día son 12 + 11. El multiplicador es 6 persona-noches (3 x 2),
// no 3 viajeros por 3 días: la estadía de 2 noches cubre la llegada y la salida sin sumar
// una noche extra. Si cambia el número de viajeros, de noches o la fórmula de
// analisisDelHotel, hay que recalcular 72, 66 y 138 juntos; un cambio suelto deja la
// prueba comparando cifras que ya no se corresponden.
test('ficha y Analizer: el subtotal estimado es el presupuesto diario por viajero y noche', () => {
  const base = { noches: 2, adultos: '3', destino: 'PUJ' };
  // 10 + 10 = 20 USD por persona y día, por 3 viajeros y 2 noches: 120 USD.
  const veinte = analisisDelHotel(ficha, { ...base, comidaPorDia: '10', transportePorDia: '10' }, FECHA);
  // 12 + 11 = 23 USD por persona y día, por 3 viajeros y 2 noches: 138 USD.
  const veintitres = analisisDelHotel(ficha, { ...base, comidaPorDia: '12', transportePorDia: '11' }, FECHA);

  assert.equal(veinte.total.estimado, 120);
  assert.equal(veintitres.total.estimado, 138);
  assert.equal(veinte.total.estimado, (10 + 10) * veinte.viajeros * veinte.noches);
  assert.equal(veintitres.total.estimado, (12 + 11) * veintitres.viajeros * veintitres.noches);
  assert.equal(veintitres.viajeros, 3);
  assert.equal(veintitres.noches, 2);
  // Las dos líneas del desglose: 72 de comida y 66 de transporte, que suman los 138 USD.
  assert.match(veintitres.costos[2].detalle, /USD 72/);
  assert.match(veintitres.transporte[1].detalle, /USD 66/);
});

test('ficha y Analizer: sin fechas conserva la tarifa publicada y pide elegirlas', () => {
  const a = analisisDelHotel(ficha, { noches: 0, comidaPorDia: '20' }, FECHA);
  assert.equal(a.total.real, 0);
  assert.equal(a.total.estimado, 0);
  assert.match(a.costos[0].detalle, /Elige las fechas/);
  assert.equal(a.costos[0].fuente?.url, ficha.enlace);
});

test('ficha y Analizer: sin precio ni traslado declara los datos faltantes', () => {
  const sinDatos = { ...ficha, precio: null, descripcion: '', fotos: [] };
  const a = analisisDelHotel(sinDatos, { noches: 2 }, FECHA);
  assert.equal(a.total.real, 0);
  assert.equal(a.costos[0].nivel, 'sin_dato');
  assert.equal(a.transporte[0].nivel, 'sin_dato');
  assert.doesNotMatch(a.costos[0].detalle, /USD/);
});

test('ficha y Analizer: un enlace directo sin contexto no adivina el país ni pierde salud', () => {
  const a = analisisDelHotel({ ...ficha, lugar: '' }, { noches: 2, destino: 'desconocido', adultos: 'NaN' }, FECHA);
  assert.equal(a.viajeros, 1);
  assert.equal(a.destino, 'tu destino');
  assert.match(a.salud[0].detalle, /pide tu destino/);
  assert.equal(a.salud.length, 4);
});

test('presupuestos: permite punto o coma decimal y descarta entradas inválidas', () => {
  assert.equal(leerEstimacion('12,50'), 12.5);
  assert.equal(leerEstimacion(' 12.50 '), 12.5);
  for (const texto of ['', '0', '-1', 'NaN', 'Infinity', '1e3', '1.234,56', '12abc']) {
    assert.equal(leerEstimacion(texto), null, texto);
  }
  const a = analisisDelHotel(ficha, { noches: 2, comidaPorDia: '-10', transportePorDia: 'texto' }, FECHA);
  assert.equal(a.total.estimado, 0);
});
