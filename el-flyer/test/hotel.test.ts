import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fichaDe, serviciosDe, serviciosDelHotel } from '../src/lib/hoteles';

const crudo = {
  id: 'abc',
  name: 'Wake Living',
  location: 'Medellín, Colombia',
  rating: 4.8,
  price_per_night: 180,
  image: 'https://media.example/hero.webp',
  description: 'Apartamentos con cocina equipada, jacuzzi y gimnasio.\n\nIncluye desayuno y wifi.',
  tier: 'Sovereign',
  api_visible: true,
  gallery: [
    { url: 'https://media.example/a.webp', area: 'exterior', caption: 'Fachada', credit: 'Stay Group' },
    { url: '', area: 'piscina', caption: 'Foto sin enlace' },
  ],
};

test('ficha: fotos y descripción salen del hotel, sin inventar nada', () => {
  const f = fichaDe(crudo)!;
  assert.equal(f.nombre, 'Wake Living');
  assert.equal(f.precio, 180);
  assert.equal(f.fotos.length, 1);
  assert.deepEqual(f.fotos[0], { url: 'https://media.example/a.webp', area: 'exterior', caption: 'Fachada', credito: 'Stay Group' });
  assert.match(f.descripcion, /cocina equipada/);
  assert.equal(f.enlace, 'https://goldstarstandardstay.online/hotel/abc-wake-living');
  assert.deepEqual(fichaDe({ ...crudo, description: undefined, gallery: null })!.fotos, []);
});

test('ficha: no abre hoteles ocultos ni del nivel Meridian', () => {
  assert.equal(fichaDe({ ...crudo, api_visible: false }), null);
  assert.equal(fichaDe({ ...crudo, tier: 'Meridian' }), null);
  assert.equal(fichaDe({ id: 'x' }), null);
});

test('servicios: solo los que el hotel menciona en su texto o en sus fotos', () => {
  const s = serviciosDelHotel(fichaDe(crudo)!);
  for (const servicio of ['Jacuzzi', 'Gimnasio', 'Cocina equipada', 'Desayuno', 'Wifi']) assert.ok(s.includes(servicio), servicio);
  for (const ausente of ['Playa', 'Admite mascotas', 'Todo incluido']) assert.ok(!s.includes(ausente), ausente);
  assert.deepEqual(serviciosDe('Hotel sin datos'), []);
  assert.deepEqual(serviciosDe('Piscina y bar junto a la playa'), ['Piscina', 'Playa', 'Bar']);
});

test('servicios: entiende las líneas cortas que publica el sitio', () => {
  assert.deepEqual(serviciosDe('5★ All Inclusive Familiar — Punta Cana.'), ['Todo incluido', 'Ideal para familias']);
  assert.deepEqual(serviciosDe('4★ Negocios y Playa — Punta Cana.'), ['Playa', 'Salas de eventos']);
});

test('servicios: una ciudad no se confunde con un servicio', () => {
  assert.deepEqual(serviciosDe('Hotel en España, cerca del centro'), []);
  assert.deepEqual(serviciosDe('Hotel con spa.'), ['Spa']);
});
