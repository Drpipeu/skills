import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clasificar, dinero, type Oferta, type Opcion } from '../src/lib/comparar';
import { type Consulta, CONSULTA_VACIA, falta, leerConsulta, pedidos } from '../src/lib/consulta';
import { atajos, diaSemana, noches, semanasDelMes, sumar } from '../src/lib/fechas';
import { cincoEstrellas, enCiudad } from '../src/lib/hoteles';
import { buscarCiudad, ciudad, CODIGOS, destinosDesde, rutaDirecta } from '../src/lib/red';

const HOY = '2026-12-28';
const base: Consulta = { ...CONSULTA_VACIA, origen: 'BOG', destinos: ['CTG'], ida: '2027-01-26', regreso: '2027-01-29', adultos: 2 };

function opcion(total: number, cambios: Partial<Oferta> = {}, sale = '2027-01-26'): Opcion {
  const tramo = (f: string) => ({ escalas: 0, segmentos: [{ sale: `${f}T08:00:00`, llega: `${f}T09:30:00`, desde: 'BOG', hasta: 'CTG', vuelo: 'AV1' }] });
  return { pedido: pedidos(base, HOY)[0], oferta: { total, moneda: 'USD', aerolinea: 'Avianca', tramos: [tramo(sale), tramo('2027-01-29')], ...cambios } };
}

test('encuentra ciudades intermedias con y sin tildes', () => {
  for (const [texto, codigo] of [['cucuta', 'CUC'], ['Cúcuta', 'CUC'], ['pereira', 'PEI'], ['ARMENIA', 'AXM'], ['monteria', 'MTR'], ['cuenca', 'CUE']])
    assert.ok(buscarCiudad(texto, CODIGOS).slice(0, 2).includes(codigo), texto);
});

test('solo ofrece destinos con ruta directa, en los dos sentidos', () => {
  const destinos = destinosDesde('CUC');
  assert.ok(destinos.includes('MDE') && !destinos.includes('MAD'));
  for (const d of destinos) assert.ok(rutaDirecta(d, 'CUC'), ciudad(d));
});

test('compara hasta tres días antes y después, sin fechas pasadas y con tope de destinos', () => {
  assert.equal(pedidos({ ...base, margen: 3 }, HOY).length, 7);
  assert.equal(pedidos({ ...base, margen: 9 }, HOY).length, 7);
  assert.equal(pedidos({ ...base, margen: 3, destinos: ['CTG', 'MDE', 'CLO', 'SMR'] }, HOY).length, 21);
  const cerca = pedidos({ ...base, margen: 3, ida: sumar(HOY, 1), regreso: sumar(HOY, 4) }, HOY);
  assert.deepEqual([...new Set(cerca.map((p) => p.ida))].sort()[0], HOY);
  assert.ok(cerca.every((p) => noches(p.ida, p.regreso!) === 3));
});

test('descarta otras fechas, escalas, otra moneda y precios sin valor', () => {
  const conEscala = opcion(100);
  conEscala.oferta.tramos[0].escalas = 1;
  const r = clasificar([opcion(300), conEscala, opcion(90, {}, '2027-01-27'), opcion(0), opcion(NaN), opcion(5, { moneda: 'COP' })]);
  assert.deepEqual(r.buenas.map((o) => o.oferta.total), [300]);
});

test('aparta precios sospechosos solo si hay con qué comparar', () => {
  const r = clasificar([200, 210, 20, 220, 230].map((n) => opcion(n)));
  assert.deepEqual(r.sospechosas.map((o) => o.oferta.total), [20]);
  assert.equal(r.buenas[0].oferta.total, 200);
  assert.equal(clasificar([opcion(20), opcion(200)]).sospechosas.length, 0);
});

test('explica qué falta y rechaza consultas dañadas', () => {
  assert.equal(falta(base, HOY), null);
  assert.match(falta({ ...base, destinos: ['XXX'] }, HOY)!, /directo/);
  assert.match(falta({ ...base, ida: '2026-01-01' }, HOY)!, /pasó/);
  assert.match(falta({ ...base, regreso: '' }, HOY)!, /regreso/);
  assert.equal(leerConsulta('{mal', HOY), null);
  assert.equal(leerConsulta(undefined, HOY), null);
  assert.equal(leerConsulta(JSON.stringify({ ...base, adultos: 99 }), HOY)?.adultos, 6);
});

test('hoteles: solo cinco estrellas visibles, del más económico al más caro y por ciudad sin tildes', () => {
  const crudos = [
    { id: '1', name: 'The Ritz Paris', location: 'París, Francia', tier: 'Apex', api_visible: true, price_per_night: 2400, rating: 4.9 },
    { id: '2', name: 'Sofitel Legend', location: 'Cartagena, Colombia', tier: 'Sovereign', api_visible: true, price_per_night: 500 },
    { id: '3', name: 'Hotel Meridian', location: 'Medellín, Colombia', tier: 'Meridian', api_visible: true, price_per_night: 200 },
    { id: '4', name: 'Hotel oculto', location: 'París, Francia', tier: 'Apex', api_visible: false, price_per_night: 100 },
  ];
  const cinco = cincoEstrellas(crudos);
  assert.deepEqual(cinco.map((h) => h.nombre), ['Sofitel Legend', 'The Ritz Paris']);
  assert.deepEqual(enCiudad(cinco, 'paris').map((h) => h.nombre), ['The Ritz Paris']);
  assert.equal(cinco[1].enlace, 'https://goldstarstandardstay.online/hotel/1-the-ritz-paris');
  assert.equal(enCiudad(cinco, '').length, 0);
});

test('calendario: semanas completas y atajos en su día', () => {
  for (const mes of [1, 2, 8]) {
    const semanas = semanasDelMes(2027, mes);
    assert.ok(semanas.every((s) => s.length === 7));
    for (const s of semanas) s.forEach((f, i) => f && assert.equal((diaSemana(f) + 6) % 7, i));
  }
  for (let i = 0; i < 7; i++) {
    const [finde] = atajos(sumar(HOY, i));
    assert.equal(diaSemana(finde.ida), 5);
    assert.ok(finde.ida > sumar(HOY, i));
    assert.equal(noches(finde.ida, finde.regreso), 2);
  }
  assert.equal(dinero(1234567.4, 'COP'), 'COP 1.234.567');
});
