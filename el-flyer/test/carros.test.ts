import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diasDeAlquiler, HORAS, resumenSolicitud, TIPOS, TRANSMISIONES } from '../src/lib/carros';

const base = { entrega: '2027-02-10', devolucion: '2027-02-14', horaEntrega: '10:00', horaDevolucion: '10:00' };

test('carros: cobra el día empezado y rechaza devoluciones imposibles', () => {
  assert.equal(diasDeAlquiler(base), 4);
  assert.equal(diasDeAlquiler({ ...base, devolucion: '2027-02-10', horaDevolucion: '16:00' }), 1);
  assert.equal(diasDeAlquiler({ ...base, devolucion: '2027-02-11', horaDevolucion: '11:00' }), 2);
  assert.equal(diasDeAlquiler({ ...base, devolucion: '2027-02-10', horaDevolucion: '08:00' }), 0);
  assert.equal(diasDeAlquiler({ ...base, entrega: '2027-02-14', devolucion: '2027-02-10' }), 0);
  assert.equal(diasDeAlquiler({ ...base, entrega: '' }), 0);
});

test('carros: el resumen dice vehículo, ciudad, fechas, horas y días', () => {
  const texto = resumenSolicitud({ ...base, ciudad: 'Punta Cana', tipo: 'suv', transmision: 'automatico' });
  assert.match(texto, /^SUV con caja automática en Punta Cana, /);
  assert.match(texto, /del mié 10 feb a las 10:00 al dom 14 feb a las 10:00/);
  assert.match(texto, /4 días de alquiler\.$/);

  const unDia = resumenSolicitud({
    ...base, ciudad: 'Cartagena', devolucion: '2027-02-10', horaDevolucion: '16:00', tipo: 'van', transmision: 'mecanico',
  });
  assert.match(unDia, /^Van con caja mecánica en Cartagena, el mié 10 feb de 10:00 a 16:00\./);
  assert.match(unDia, /1 día de alquiler\.$/);
});

test('carros: opciones completas y horas con formato', () => {
  assert.deepEqual(TIPOS.map((t) => t.valor), ['compacto', 'sedan', 'suv', 'van']);
  assert.deepEqual(TRANSMISIONES.map((t) => t.valor), ['automatico', 'mecanico']);
  assert.ok(HORAS.every((h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h)));
});
