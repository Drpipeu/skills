// Pruebas del contrato de la herramienta `atomgel`.
//
// La skill no tiene código propio: su lógica vive en SKILL.md y HERRAMIENTA.md.
// Estas pruebas leen los dos archivos y fallan cuando el contrato de las nueve
// acciones deja de coincidir consigo mismo: los campos que usa cada acción,
// sus límites, la forma de la respuesta y los catorce campos obligatorios de
// una molécula.
//
// Se ejecutan con `node --test skills/productivity/atomgel/test.ts`.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const carpeta = new URL(".", import.meta.url);
const leer = (archivo: string): string => readFileSync(new URL(archivo, carpeta), "utf8");

const herramienta = leer("HERRAMIENTA.md");
const skill = leer("SKILL.md");
const manifiesto = leer("agents/openai.yaml");

/** Las nueve acciones, en orden alfabético para comparar sin depender del orden. */
const ACCIONES = [
  "alimentar",
  "buscar_cubos",
  "calificar",
  "guardar_gelatina",
  "guardar_molecula",
  "iac",
  "listar_atomos",
  "proponer_mezcla",
  "ver",
];

/** Los cinco criterios del puntaje de una gelatina. */
const CRITERIOS = ["asimetria", "costo_entrada", "defendibilidad", "desatencion", "velocidad"];

/** Los catorce campos que separan una molécula de una gelatina. */
const CAMPOS_MOLECULA = [
  "canales",
  "cliente_ideal",
  "estado_del_arte",
  "experimento_umbral",
  "guardarrail",
  "loop_crecimiento",
  "north_star",
  "plan_30_60_90",
  "posicionamiento",
  "precio",
  "producto",
  "regla_parada",
  "riesgos",
  "senal_temprana",
];

/** Los cuatro componentes del índice de avance del conocimiento. */
const COMPONENTES_IAC = ["calibracion", "certeza", "cobertura", "exploracion"];

/** Trocea el documento por encabezados `### `acción``. */
function secciones(texto: string): Map<string, string> {
  const mapa = new Map<string, string>();
  let actual: string | null = null;
  let cuerpo: string[] = [];
  for (const linea of texto.split("\n")) {
    const encabezado = /^### `([a-z_]+)`$/.exec(linea);
    if (encabezado !== null || /^## /.test(linea)) {
      if (actual !== null) mapa.set(actual, cuerpo.join("\n").trim());
      actual = encabezado === null ? null : encabezado[1];
      cuerpo = [];
      continue;
    }
    if (actual !== null) cuerpo.push(linea);
  }
  if (actual !== null) mapa.set(actual, cuerpo.join("\n").trim());
  return mapa;
}

const SECCIONES = secciones(herramienta);

function seccion(accion: string): string {
  const cuerpo = SECCIONES.get(accion);
  if (cuerpo === undefined) throw new Error(`HERRAMIENTA.md no documenta la acción ${accion}`);
  return cuerpo;
}

type Fila = { nombres: string[]; tipo: string; usan: string[] };

/** Lee la tabla "Campos de entrada" de HERRAMIENTA.md. */
function tablaDeCampos(texto: string): Fila[] {
  const filas: Fila[] = [];
  let dentro = false;
  for (const linea of texto.split("\n")) {
    if (/^## /.test(linea)) dentro = linea.trim() === "## Campos de entrada";
    if (!dentro || !linea.startsWith("|")) continue;
    const celdas = linea
      .split("|")
      .slice(1, -1)
      .map((celda) => celda.trim());
    if (celdas.length !== 3 || celdas[0] === "Campo" || /^-+$/.test(celdas[0])) continue;
    filas.push({
      nombres: [...celdas[0].matchAll(/`([^`]+)`/g)].map((m) => m[1]),
      tipo: celdas[1],
      usan:
        celdas[2] === "todas"
          ? ["todas"]
          : [...celdas[2].matchAll(/`([^`]+)`/g)].map((m) => m[1]),
    });
  }
  return filas;
}

const TABLA = tablaDeCampos(herramienta);

/** Los campos que la tabla asigna a una acción, incluidos los de "todas". */
function camposDe(accion: string): string[] {
  return TABLA.filter((fila) => fila.usan.includes("todas") || fila.usan.includes(accion))
    .flatMap((fila) => fila.nombres)
    .sort();
}

// 1: el contrato se sostiene entre los dos archivos

test("HERRAMIENTA.md documenta exactamente las nueve acciones", () => {
  assert.deepEqual([...SECCIONES.keys()].sort(), ACCIONES);
});

test("SKILL.md nombra las nueve acciones que documenta la herramienta", () => {
  const citadas = new Set(
    [...skill.matchAll(/`([a-z_]+)`/g)]
      .map((m) => m[1])
      .filter((nombre) => ACCIONES.includes(nombre)),
  );
  assert.deepEqual([...citadas].sort(), ACCIONES);
});

test("SKILL.md apunta al contrato campo por campo", () => {
  assert.match(skill, /\[HERRAMIENTA\.md\]\(\.\/HERRAMIENTA\.md\)/);
});

test("la skill se presenta con su nombre y su descripción", () => {
  assert.match(skill, /^---\nname: atomgel\n/);
  assert.match(skill, /description: "Agente de marketing AtomGel/);
  assert.match(manifiesto, /display_name: "AtomGel"/);
});

test("cada acción dice qué devuelve", () => {
  for (const accion of ACCIONES) assert.match(seccion(accion), /devuelve/i, accion);
});

test("la tabla de campos solo nombra acciones que existen", () => {
  for (const fila of TABLA) {
    for (const accion of fila.usan) {
      if (accion === "todas") continue;
      assert.ok(
        ACCIONES.includes(accion),
        `la tabla de campos nombra ${accion}, que no es una de las nueve acciones`,
      );
    }
  }
});

test("cada campo de la tabla declara tipo y al menos una acción", () => {
  for (const fila of TABLA) {
    assert.ok(fila.nombres.length > 0, "una fila de la tabla no nombra ningún campo");
    assert.ok(fila.tipo.length > 0, `el campo ${fila.nombres.join(", ")} no declara tipo`);
    assert.ok(fila.usan.length > 0, `el campo ${fila.nombres.join(", ")} no declara qué acción lo usa`);
  }
});

test("una acción desconocida devuelve la lista de acciones válidas", () => {
  assert.match(herramienta, /## Acción desconocida/);
  assert.match(herramienta, /`acciones_validas`/);
});

test("los campos compuestos se aceptan también como texto JSON", () => {
  assert.match(herramienta, /`datos` y `cubos` también se aceptan como texto JSON/);
});

// 2: cada acción, con los campos que la tabla le asigna

test("listar_atomos: sin más campos y con los cuatro totales", () => {
  const cuerpo = seccion("listar_atomos");
  assert.deepEqual(camposDe("listar_atomos"), ["accion"]);
  assert.match(cuerpo, /Sin más campos/);
  for (const total of ["atomos", "gelatinas", "moleculas", "calificaciones"]) {
    assert.ok(cuerpo.includes(`\`${total}\``), `falta el total ${total}`);
  }
});

test("buscar_cubos: consulta, filtro por átomo y tope de diez", () => {
  const cuerpo = seccion("buscar_cubos");
  assert.deepEqual(camposDe("buscar_cubos"), ["accion", "atomo", "consulta", "n"]);
  assert.match(cuerpo, /palabra por palabra/);
  assert.match(cuerpo, /filtro exacto, opcional/);
  assert.match(cuerpo, /10 por defecto/);
  assert.match(cuerpo, /`total` y `cubos`/);
  assert.match(cuerpo, /160 caracteres/);
});

test("ver: pide el id y sugiere ids reales cuando no existe", () => {
  const cuerpo = seccion("ver");
  assert.deepEqual(camposDe("ver"), ["accion", "id"]);
  assert.match(cuerpo, /`objeto` completo/);
  assert.match(cuerpo, /`calificaciones`/);
  assert.match(cuerpo, /`sugerencia`/);
});

test("alimentar: hasta 50 cubos, seis palabras y solapamiento de 0,85", () => {
  const cuerpo = seccion("alimentar");
  assert.deepEqual(camposDe("alimentar"), ["accion", "atomo", "cubos", "fuente", "texto", "titulo"]);
  assert.match(cuerpo, /hasta 50/);
  assert.match(cuerpo, /menos de 6 palabras/);
  assert.match(cuerpo, /0,85 o más/);
  assert.match(cuerpo, /`guardados` y `rechazados`/);
  assert.match(cuerpo, /`ok: true` solo si guardó al menos uno/);
  assert.match(cuerpo, /Un cubo sin fuente no entra/);
});

test("proponer_mezcla: tres pares por defecto, lente por defecto y repetidas", () => {
  const cuerpo = seccion("proponer_mezcla");
  assert.deepEqual(camposDe("proponer_mezcla"), ["accion", "atomo", "cubo_a", "cubo_b", "lente", "n"]);
  assert.match(cuerpo, /3 por defecto, máximo 20/);
  assert.match(cuerpo, /por defecto "Innovación Disruptiva"/);
  assert.match(cuerpo, /`repetida: true`/);
  for (const regla of ["es el mismo cubo", "los dos son del mismo átomo", "ancestro", "nivel 4"]) {
    assert.ok(cuerpo.includes(regla), `falta la regla: ${regla}`);
  }
});

test("guardar_gelatina: cinco criterios de 0 a 5 y las tres clases", () => {
  const cuerpo = seccion("guardar_gelatina");
  assert.deepEqual(camposDe("guardar_gelatina"), [
    "accion",
    "cubo_a",
    "cubo_b",
    "datos",
    "lente",
    "titulo",
  ]);
  assert.match(cuerpo, /cinco criterios de 0 a 5/);
  for (const criterio of CRITERIOS) {
    assert.ok(cuerpo.includes(`\`${criterio}\``), `falta el criterio ${criterio}`);
  }
  assert.equal(CRITERIOS.length, 5);
  assert.equal(CRITERIOS.length * 5, 25);
  assert.match(cuerpo, /`total_sobre_25`/);
  assert.match(cuerpo, /20 o más es disrupción fuerte/);
  assert.match(cuerpo, /14 o más prometedora/);
  assert.match(cuerpo, /menos que eso sostenida/);
});

test("guardar_molecula: los catorce campos obligatorios y la k", () => {
  const cuerpo = seccion("guardar_molecula");
  assert.deepEqual(camposDe("guardar_molecula"), ["accion", "datos", "titulo"]);
  assert.match(cuerpo, /catorce campos, todos obligatorios/);
  assert.equal(CAMPOS_MOLECULA.length, 14);
  for (const campo of CAMPOS_MOLECULA) {
    assert.ok(cuerpo.includes(`\`${campo}\``), `falta el campo obligatorio ${campo}`);
  }
  assert.match(cuerpo, /`cubos_a` y `cubos_b`/);
  assert.match(cuerpo, /la misma cantidad de ids de cada lado/);
  assert.match(cuerpo, /los lista en `faltan`/);
  assert.match(cuerpo, /`id`, la `k`/);
});

test("calificar: nota entera de 1 a 5, con evaluador y sin cubos sueltos", () => {
  const cuerpo = seccion("calificar");
  assert.deepEqual(camposDe("calificar"), ["accion", "evaluador", "id", "nota"]);
  assert.match(cuerpo, /entero de 1 a 5/);
  assert.match(cuerpo, /La nota la pone una persona, nunca tú/);
  assert.match(cuerpo, /Un cubo suelto no se califica/);
  assert.match(cuerpo, /`cubos_actualizados`/);
});

test("iac: cuatro componentes sobre 25 que suman 100", () => {
  const cuerpo = seccion("iac");
  assert.deepEqual(camposDe("iac"), ["accion"]);
  assert.match(cuerpo, /sobre 100/);
  assert.match(cuerpo, /cuatro componentes sobre 25/);
  for (const componente of COMPONENTES_IAC) {
    assert.ok(cuerpo.includes(`\`${componente}\``), `falta el componente ${componente}`);
  }
  assert.equal(COMPONENTES_IAC.length, 4);
  assert.equal(COMPONENTES_IAC.length * 25, 100);
  for (const extra of ["pares", "gelatinas_calificadas", "atomos_menos_alimentados"]) {
    assert.ok(cuerpo.includes(`\`${extra}\``), `falta ${extra} en la respuesta`);
  }
});
