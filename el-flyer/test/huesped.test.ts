import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HUESPED_VACIO, huespedLimpio, huespedValido, validarHuesped } from '../src/lib/huesped';

const completo = { nombre: 'Ana María Restrepo', correo: 'ana@ejemplo.com', telefono: '+57 300 123 4567', documento: '' };

test('huésped: unos datos completos pasan sin errores', () => {
  assert.deepEqual(validarHuesped(completo), {});
  assert.equal(huespedValido(completo), true);
  assert.equal(huespedValido(HUESPED_VACIO), false);
});

test('huésped: pide nombre y apellido, no una sola palabra', () => {
  assert.match(validarHuesped({ ...completo, nombre: '' }).nombre!, /nombre completo/);
  assert.match(validarHuesped({ ...completo, nombre: '   ' }).nombre!, /nombre completo/);
  assert.match(validarHuesped({ ...completo, nombre: 'Ana' }).nombre!, /nombre y apellido/);
  assert.equal(validarHuesped({ ...completo, nombre: 'Ana  de   la Cruz' }).nombre, undefined);
});

test('huésped: el correo tiene que poder recibir la confirmación', () => {
  for (const correo of ['', 'ana', 'ana@', 'ana@ejemplo', 'ana ejemplo@correo.com']) {
    assert.ok(validarHuesped({ ...completo, correo }).correo, correo);
  }
  assert.equal(validarHuesped({ ...completo, correo: 'ana.restrepo@correo.ejemplo.com' }).correo, undefined);
});

test('huésped: el teléfono acepta separadores e indicativo, pero no letras ni números cortos', () => {
  for (const telefono of ['3001234567', '+57 300 123 4567', '(300) 123-4567', '+1 305.555.0100']) {
    assert.equal(validarHuesped({ ...completo, telefono }).telefono, undefined, telefono);
  }
  for (const telefono of ['', '12345', 'abc1234567', '300 123 4567 8901 2345']) {
    assert.ok(validarHuesped({ ...completo, telefono }).telefono, telefono);
  }
});

test('huésped: el documento es opcional y se valida solo si lo escriben', () => {
  assert.equal(validarHuesped({ ...completo, documento: '' }).documento, undefined);
  assert.equal(validarHuesped({ ...completo, documento: '12345678' }).documento, undefined);
  assert.equal(validarHuesped({ ...completo, documento: 'ab-1234' }).documento, undefined);
  assert.ok(validarHuesped({ ...completo, documento: '12.345.678' }).documento);
  assert.ok(validarHuesped({ ...completo, documento: '123' }).documento);
});

test('huésped: los datos se guardan sin espacios sobrantes ni separadores', () => {
  assert.deepEqual(
    huespedLimpio({ nombre: '  Ana   María Restrepo ', correo: ' Ana@Ejemplo.COM ', telefono: '+57 (300) 123-4567 ', documento: ' ab-1234 ' }),
    { nombre: 'Ana María Restrepo', correo: 'ana@ejemplo.com', telefono: '+573001234567', documento: 'AB-1234' },
  );
});
