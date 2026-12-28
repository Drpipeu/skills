/** Fechas de calendario como "AAAA-MM-DD", sin hora ni zona. */
const DIA = 86_400_000;
const utc = (f: string) => new Date(`${f}T12:00:00Z`);
const texto = (d: Date) => d.toISOString().slice(0, 10);

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export function hoy(ahora = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${p(ahora.getMonth() + 1)}-${p(ahora.getDate())}`;
}
export const sumar = (f: string, dias: number) => texto(new Date(utc(f).getTime() + dias * DIA));
export const noches = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / DIA);
/** 0 = domingo. */
export const diaSemana = (f: string) => utc(f).getUTCDay();
export const corta = (f: string) => `${DIAS[diaSemana(f)]} ${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1].slice(0, 3)}`;
export const larga = (f: string) => `${Number(f.slice(8))} de ${MESES[Number(f.slice(5, 7)) - 1]} de ${f.slice(0, 4)}`;

/** Semanas (de lunes a domingo) de un mes; null son casillas vacías. */
export function semanasDelMes(anio: number, mes: number) {
  const primero = `${anio}-${String(mes).padStart(2, '0')}-01`;
  const casillas: (string | null)[] = Array((diaSemana(primero) + 6) % 7).fill(null);
  for (let f = primero; f.slice(0, 7) === primero.slice(0, 7); f = sumar(f, 1)) casillas.push(f);
  while (casillas.length % 7) casillas.push(null);
  return Array.from({ length: casillas.length / 7 }, (_, i) => casillas.slice(i * 7, i * 7 + 7));
}

export function atajos(desde: string) {
  // El viernes de hoy ya es tarde para planear: se toma el siguiente viernes futuro.
  const viernes = sumar(desde, (5 - diaSemana(desde) + 7) % 7 || 7);
  const lunes = sumar(desde, (1 - diaSemana(desde) + 7) % 7 || 7);
  const enUnMes = sumar(viernes, 28);
  return [
    { titulo: 'Próximo fin de semana', ida: viernes, regreso: sumar(viernes, 2) },
    { titulo: 'Fin de semana siguiente', ida: sumar(viernes, 7), regreso: sumar(viernes, 9) },
    { titulo: 'Próxima semana', ida: lunes, regreso: sumar(lunes, 4) },
    { titulo: '7 noches en un mes', ida: enUnMes, regreso: sumar(enUnMes, 7) },
  ];
}
