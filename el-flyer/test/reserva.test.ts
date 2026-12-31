import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contratoReserva, enlaceReserva, nochesReservables, paxDe, reservaDeUrl } from '../src/lib/reserva';

const hotel = { id: 'abc', nombre: 'Wake Living' };
const huesped = { nombre: 'Ana Pérez', correo: 'ana@example.com', telefono: '+573001234567', documento: 'CC123456' };
const estancia = { ida: '2027-02-10', regreso: '2027-02-13' };
const enlace = 'https://goldstarstandardstay.online/hotel/abc-wake-living';

test('reserva: el contrato usa los campos que espera el sitio', () => {
  assert.deepEqual(contratoReserva(hotel, estancia, huesped, 2), {
    hotel_id: 'abc',
    hotel_name: 'Wake Living',
    client_name: 'Ana Pérez',
    client_email: 'ana@example.com',
    client_phone: '+573001234567',
    check_in: '2027-02-10',
    check_out: '2027-02-13',
    pax: 2,
  });
});

test('reserva: los viajeros nunca bajan de uno', () => {
  assert.equal(paxDe('3'), 3);
  assert.equal(paxDe(2), 2);
  for (const vacio of ['', '0', '-2', 'dos', undefined]) assert.equal(paxDe(vacio), 1);
});

test('reserva: sin fechas que el sitio acepte no hay contrato', () => {
  assert.equal(contratoReserva(hotel, { ida: '', regreso: '' }, huesped), null);
  assert.equal(contratoReserva(hotel, { ida: '2027-02-10', regreso: '' }, huesped), null);
  assert.equal(contratoReserva(hotel, { ida: '2027-02-10', regreso: '2027-02-10' }, huesped), null);
  assert.equal(contratoReserva(hotel, { ida: '2027-02-13', regreso: '2027-02-10' }, huesped), null);
});

test('reserva: respeta el máximo de 60 noches del sitio', () => {
  assert.equal(nochesReservables({ ida: '2027-01-01', regreso: '2027-03-02' }), 60);
  assert.equal(nochesReservables({ ida: '2027-01-01', regreso: '2027-03-03' }), 0);
  assert.equal(contratoReserva(hotel, { ida: '2027-01-01', regreso: '2027-03-03' }, huesped), null);
});

test('reserva: el enlace lleva el contrato en la dirección', () => {
  const enlaceConDatos = enlaceReserva(enlace, contratoReserva(hotel, estancia, huesped, '2')!);
  assert.ok(enlaceConDatos.startsWith(`${enlace}?`), enlaceConDatos);
  assert.match(enlaceConDatos, /check_in=2027-02-10/);
  assert.match(enlaceConDatos, /check_out=2027-02-13/);
  assert.match(enlaceConDatos, /pax=2/);
  assert.match(enlaceConDatos, /hotel_id=abc/);
  assert.match(enlaceConDatos, /client_email=ana%40example\.com/);
  assert.match(enlaceConDatos, /client_phone=%2B573001234567/);
  assert.match(enlaceConDatos, /client_name=Ana%20P%C3%A9rez/);
  assert.ok(!enlaceConDatos.includes('documento'), enlaceConDatos);
  assert.ok(!enlaceConDatos.includes('CC123456'), enlaceConDatos);
});

test('reserva: la dirección de vuelta se lee como reserva lista para el formulario', () => {
  const { estancia: fechas, huesped: datos } = reservaDeUrl({
    check_in: '2027-02-10',
    check_out: '2027-02-13',
    pax: '3',
    client_name: '  Ana   Pérez ',
    client_email: 'Ana@Example.com',
    client_phone: '+57 300 123 4567',
  });
  assert.deepEqual(fechas, { ida: '2027-02-10', regreso: '2027-02-13' });
  assert.deepEqual(datos, { nombre: 'Ana Pérez', correo: 'ana@example.com', telefono: '+573001234567', documento: '' });
});

test('reserva: una dirección sin datos deja el formulario vacío', () => {
  const { estancia: fechas, huesped: datos } = reservaDeUrl({});
  assert.deepEqual(fechas, { ida: '', regreso: '' });
  assert.deepEqual(datos, { nombre: '', correo: '', telefono: '', documento: '' });
});

test('reserva: las fechas que el sitio no aceptaría no se precargan', () => {
  assert.deepEqual(reservaDeUrl({ check_in: '2027-02-13', check_out: '2027-02-10' }).estancia, { ida: '', regreso: '' });
  assert.deepEqual(reservaDeUrl({ check_in: '2027-01-01', check_out: '2027-03-03' }).estancia, { ida: '', regreso: '' });
  assert.deepEqual(reservaDeUrl({ check_in: 'ayer', check_out: 'mañana' }).estancia, { ida: '', regreso: '' });
});

test('reserva: el enlace y su lectura hablan el mismo idioma', () => {
  const url = new URL(enlaceReserva(enlace, contratoReserva(hotel, estancia, huesped, 2)!));
  const campo = (nombre: string) => url.searchParams.get(nombre) ?? undefined;
  const vuelta = reservaDeUrl({
    check_in: campo('check_in'),
    check_out: campo('check_out'),
    pax: campo('pax'),
    client_name: campo('client_name'),
    client_email: campo('client_email'),
    client_phone: campo('client_phone'),
  });
  assert.deepEqual(vuelta.estancia, estancia);
  assert.deepEqual(vuelta.huesped, { ...huesped, documento: '' });
});

test('reserva: sin contrato el enlace no cambia y un enlace con parámetros no se rompe', () => {
  assert.equal(enlaceReserva(enlace, null), enlace);
  const conQuery = enlaceReserva(`${enlace}?idioma=es`, contratoReserva(hotel, estancia, huesped)!);
  assert.ok(conQuery.startsWith(`${enlace}?idioma=es&`), conQuery);
});
