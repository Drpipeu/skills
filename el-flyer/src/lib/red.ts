import datos from '../datos/red.json';

export type Ruta = { minutos: number; aerolineas: string[] };

const aeropuertos = datos.aeropuertos as unknown as Record<string, [string, string]>;
const paises = datos.paises as Record<string, string>;
const aerolineas = datos.aerolineas as Record<string, string>;

export const CODIGOS = Object.keys(aeropuertos);

// Cada tramo viene como "CTG0hAVLA": destino, minutos/5 en base 36 y aerolíneas de dos letras.
const vecinos = new Map<string, Map<string, Ruta>>(CODIGOS.map((c) => [c, new Map()]));
for (const [origen, tramos] of Object.entries(datos.rutas as Record<string, string>)) {
  for (const t of tramos.split(' ')) {
    const destino = t.slice(0, 3);
    const ruta = { minutos: parseInt(t.slice(3, 5), 36) * 5, aerolineas: t.slice(5).match(/../g) ?? [] };
    vecinos.get(origen)?.set(destino, ruta);
    vecinos.get(destino)?.set(origen, ruta);
  }
}

export const ciudad = (c: string) => aeropuertos[c]?.[0] ?? c;
export const pais = (c: string) => paises[aeropuertos[c]?.[1]] ?? '';
export const nombreAerolinea = (c: string) => aerolineas[c] ?? c;
export const rutaDirecta = (a: string, b: string) => vecinos.get(a)?.get(b);

const posicion = new Map(CODIGOS.map((c, i) => [c, i]));
export const destinosDesde = (origen: string) =>
  [...(vecinos.get(origen)?.keys() ?? [])].sort((a, b) => posicion.get(a)! - posicion.get(b)!);

export const sinTildes = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const indice = new Map(CODIGOS.map((c) => [c, { ciudad: sinTildes(ciudad(c)), pais: sinTildes(pais(c)) }]));

export function buscarCiudad(texto: string, codigos: string[]) {
  const q = sinTildes(texto);
  if (!q) return codigos;
  const puntaje = (c: string) => {
    const i = indice.get(c)!;
    if (c.toLowerCase() === q) return 0;
    if (i.ciudad.startsWith(q)) return 1;
    if (i.ciudad.split(/[^a-z0-9]+/).some((p) => p.startsWith(q)) || i.ciudad.includes(` ${q}`)) return 2;
    if (i.pais.startsWith(q)) return 3;
    return 9;
  };
  return codigos
    .map((c) => [puntaje(c), c] as const)
    .filter(([p]) => p < 9)
    .sort((a, b) => a[0] - b[0])
    .map(([, c]) => c);
}
