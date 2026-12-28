/** Datos que el hotel necesita para identificar y contactar al huésped. */
export type Huesped = {
  nombre: string;
  correo: string;
  telefono: string;
  /** Opcional: el check-in lo pide, la reserva no siempre. */
  documento: string;
};

export type ErroresHuesped = Partial<Record<keyof Huesped, string>>;

export const HUESPED_VACIO: Huesped = { nombre: '', correo: '', telefono: '', documento: '' };

const CORREO = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const TELEFONO = /^\+?\d{7,15}$/;
const DOCUMENTO = /^[a-z0-9-]{5,20}$/i;

/** Teléfono en dígitos, con el indicativo si lo escribieron. */
export const telefonoLimpio = (t: string) => t.trim().replace(/[\s().-]/g, '');

/** Espacios simples, correo en minúsculas y teléfono sin separadores. */
export function huespedLimpio(h: Huesped): Huesped {
  return {
    nombre: h.nombre.trim().replace(/\s+/g, ' '),
    correo: h.correo.trim().toLowerCase(),
    telefono: telefonoLimpio(h.telefono),
    documento: h.documento.trim().toUpperCase(),
  };
}

/** Lo mínimo para que el hotel pueda contactar al huésped antes de abrir su sitio. */
export function validarHuesped(h: Huesped): ErroresHuesped {
  const errores: ErroresHuesped = {};
  const { nombre, correo, telefono, documento } = huespedLimpio(h);

  if (!nombre) errores.nombre = 'Escribe el nombre completo del huésped.';
  else if (nombre.split(' ').filter((p) => p.length >= 2).length < 2) errores.nombre = 'Escribe nombre y apellido.';

  if (!correo) errores.correo = 'Escribe un correo para la confirmación.';
  else if (!CORREO.test(correo)) errores.correo = 'Ese correo no parece válido. Revísalo.';

  if (!telefono) errores.telefono = 'Escribe un teléfono de contacto.';
  else if (!TELEFONO.test(telefono)) errores.telefono = 'Escribe de 7 a 15 dígitos, con el indicativo si es del exterior.';

  if (documento && !DOCUMENTO.test(documento)) errores.documento = 'El documento lleva de 5 a 20 letras o números, sin puntos.';

  return errores;
}

export const huespedValido = (h: Huesped) => Object.keys(validarHuesped(h)).length === 0;
