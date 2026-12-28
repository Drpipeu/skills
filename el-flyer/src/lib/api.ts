import { SITIO } from '../datos/enlaces';
import type { Oferta } from './comparar';
import type { Pedido } from './consulta';

// Identificador público del sitio existente. No es una clave.
const APP_ID = '6a67f27f7d04c2e02070b703';

export class ErrorApi extends Error {
  constructor(mensaje: string, readonly estado = 0) {
    super(mensaje);
  }
}

async function enviar(ruta: string, cuerpo: unknown, token?: string | null) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), 45_000);
  let r: Response;
  let datos: any;
  try {
    r = await fetch(SITIO + ruta, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Id': APP_ID,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(cuerpo),
      signal: control.signal,
    });
    datos = await r.json().catch(() => null);
  } catch {
    throw new ErrorApi('Sin respuesta. Revisa tu conexión e intenta de nuevo.');
  } finally {
    clearTimeout(reloj);
  }
  if (!r.ok) throw new ErrorApi(datos?.error ?? 'No pudimos consultar a las aerolíneas. Intenta de nuevo.', r.status);
  return datos;
}

export async function entrar(correo: string, clave: string): Promise<string> {
  try {
    const r = await enviar(`/api/apps/${APP_ID}/auth/login`, { email: correo, password: clave });
    if (r?.access_token) return r.access_token;
  } catch (e) {
    if (!(e instanceof ErrorApi) || e.estado === 0) throw e;
    if (e.estado === 400 || e.estado === 401) throw new ErrorApi('El correo o la contraseña no coinciden.', e.estado);
  }
  throw new ErrorApi('No pudimos iniciar tu sesión. Intenta más tarde.');
}

const VIGENCIA = 10 * 60_000;
const VENTANA = 60 * 60_000;
const MAX_POR_HORA = 60;
const guardadas = new Map<string, { hasta: number; ofertas: Promise<Oferta[]> }>();
let recientes: number[] = [];

export function olvidarPrecios() {
  guardadas.clear();
}

/** Precios reales de una ruta. Repite la respuesta durante diez minutos para no gastar consultas. */
export function precios(p: Pedido, token: string): Promise<Oferta[]> {
  const llave = JSON.stringify(p);
  const ahora = Date.now();
  const previa = guardadas.get(llave);
  if (previa && previa.hasta > ahora) return previa.ofertas;

  recientes = recientes.filter((t) => t > ahora - VENTANA);
  if (recientes.length >= MAX_POR_HORA)
    return Promise.reject(new ErrorApi('Llegaste al límite de consultas por hora. Intenta más tarde.', 429));
  recientes.push(ahora);

  const ofertas = enviar('/functions/duffel-precios', {
    origen: p.origen, destino: p.destino, fecha_ida: p.ida, fecha_regreso: p.regreso, adultos: p.adultos, solo_directos: true,
  }, token).then((r) => {
    if (r?.error) throw new ErrorApi(r.error);
    if (!r?.configured) throw new ErrorApi('Los precios en vivo no están disponibles ahora.');
    if (r.modo_real === false) throw new ErrorApi('El servicio de vuelos está en modo de prueba, por eso no mostramos precios.');
    return (r.offers ?? []) as Oferta[];
  });
  guardadas.set(llave, { hasta: ahora + VIGENCIA, ofertas });
  ofertas.catch(() => guardadas.delete(llave));
  return ofertas;
}
