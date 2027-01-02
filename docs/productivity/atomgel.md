## What it does

`atomgel` is a marketing [agent](https://www.aihero.dev/ai-coding-dictionary/agent) that turns sourced knowledge into campaigns you can run and measure. It crosses marketing with consumer psychology, and with whatever third domain you feed it, hunting for angles a competitor reading the same category would miss. It answers in Latin American Spanish, because the campaigns it writes have to ship in Spanish.

It has no marketing opinions of its own. Every angle comes from a **cube**: one idea, one source, stored in a memory that only ever gains rows. When the sources do not support a claim, it asks you for the evidence instead of filling the gap, and it will not save anything it cannot attach a source to.

## When to reach for it

Type `/atomgel`, or the agent reaches for it automatically when the work is a campaign, an angle, a positioning, or a product idea that has to rest on evidence.

| What you have | Reach for |
| --- | --- |
| A brief and a catalog of sources | `atomgel`: it mixes them, scores the mix, and builds the campaign |
| A question you have not sourced yet | [research](https://aihero.dev/skills-research): it gathers the cited material that becomes cubes |
| A campaign whose goal, customer or budget is still vague | [grill-me](https://aihero.dev/skills-grill-me): settle the brief before mixing anything |
| Code, docs or infrastructure work | Not this one: it writes campaigns, not software |

## Prerequisites

The skill is only as good as the tool behind it: something that implements the nine actions in [HERRAMIENTA.md](https://github.com/mattpocock/skills/blob/main/skills/productivity/atomgel/HERRAMIENTA.md), with a loaded catalog. The reference implementation is two n8n workflows, `AtomGel · Herramienta` for the actions and `AtomGel · Cargar catálogo de marketing` for the one-time load of 25 cubes. Any [harness](https://www.aihero.dev/ai-coding-dictionary/harness) that exposes those actions works the same way.

With no tool available the skill says so and stops. That is the intended behaviour, not a failure: a marketing agent with no memory would invent the evidence it was built to respect.

## Verificación Manual

La implementación de referencia responde en la URL del webhook del workflow `AtomGel · Herramienta`: abre ese workflow en n8n, abre su nodo Webhook y copia la URL de producción. Un POST lleva una acción, en JSON, con `accion` y los campos que esa acción lee. El contrato campo por campo está en [HERRAMIENTA.md](https://github.com/mattpocock/skills/blob/main/skills/productivity/atomgel/HERRAMIENTA.md).

```bash
curl -s -X POST "https://<host-de-n8n>/webhook/<ruta-de-atomgel>" \
  -H "Content-Type: application/json" \
  -d '{"accion":"listar_atomos"}'
```

Una llamada que funcionó responde `{"respuesta":{"ok":true,...}}`. Una que no responde `ok: false` con `error`, y con `faltan` cuando falta un campo. Las dos son el workflow haciendo su trabajo; solo un timeout, un 404 o un 500 significan que el cableado está mal.

Corre las nueve en este orden, porque cada una necesita un id que devolvió la anterior.

| Acción | Qué trae una respuesta sana |
| --- | --- |
| `listar_atomos` | `atomos` con su número de cubos, más `gelatinas`, `moleculas` y `calificaciones`. Si `atomos` vuelve vacío, el catálogo nunca se cargó: corre `AtomGel · Cargar catálogo de marketing` una vez. |
| `buscar_cubos` | `total`, y `cubos` con `id`, `atomo`, `titulo`, `nivel` y una `sintesis` cortada a 160 caracteres. |
| `ver` | `objeto` con su `texto` completo y su `fuente`, más sus `calificaciones`. Un id inventado responde `ok: false` con una `sugerencia`, que es el caso negativo que vale la pena probar. |
| `alimentar` | `guardados` y `rechazados` con el motivo de cada uno, y `ok: true` solo si entró al menos un cubo. Un `texto` de cinco palabras, o uno sin `fuente`, tiene que volver en `rechazados`. |
| `proponer_mezcla` | Los dos cubos completos, con texto y fuente, más un `conector` y, cuando el par ya existe con ese lente, `repetida: true` con la gelatina que encontró. |
| `guardar_gelatina` | `id`, `total_sobre_25`, `nivel` y `clase`. Un insight copiado de uno de los dos cubos tiene que ser rechazado. |
| `guardar_molecula` | `id` y `k`, más el aviso de que precio, demanda y plan son supuestos. Mándala una vez con un campo faltante: `ok: false` y `faltan` tienen que nombrar ese campo, que es la comprobación más barata de las catorce. |
| `calificar` | `cubos_actualizados`. Un id de cubo suelto, o una `nota` fuera de 1 a 5, tiene que ser rechazada. |
| `iac` | El índice sobre 100, sus cuatro componentes sobre 25, `pares`, `gelatinas_calificadas` y `atomos_menos_alimentados`. |

Dos cosas antes de empezar. La memoria solo agrega filas y no hay acción de borrar, así que un cubo de prueba que alimentes se queda: alimenta algo que de verdad quieras, o corre las comprobaciones contra una copia del workflow con su propia tabla. Y `calificar` registra la nota de una persona, así que dale una real; el índice la usa para calibrar el puntaje automático.

Una acción desconocida es la comprobación que no toca nada: `{"accion":"no_existe"}` responde `ok: false` con `acciones_validas`, y esa lista tiene que traer las nueve.

### Un cuerpo completo por acción

Cada bloque trae `accion` y todos los campos que esa acción lee, así que se puede pegar tal cual. Cambia los ids por los que devolvió la llamada anterior.

**`listar_atomos`**

```json
{
  "accion": "listar_atomos"
}
```

**`buscar_cubos`**

```json
{
  "accion": "buscar_cubos",
  "consulta": "prueba social",
  "atomo": "Marketing",
  "n": 5
}
```

**`ver`**

```json
{
  "accion": "ver",
  "id": "cubo_7f3a2c"
}
```

**`alimentar`**

```json
{
  "accion": "alimentar",
  "titulo": "Las normas del grupo mueven más que la fuerza de voluntad",
  "texto": "Las personas ajustan su conducta a lo que ven hacer a su grupo, sobre todo cuando la decisión es visible para los demás.",
  "atomo": "Psicología del consumidor",
  "fuente": "Cialdini, R. B. (2003). Crafting normative messages to protect the environment. Current Directions in Psychological Science, 12(4), 105-109. https://doi.org/10.1111/1467-8721.01242"
}
```

En lote, `cubos` lleva hasta 50 objetos con esos mismos cuatro campos.

**`proponer_mezcla`**

```json
{
  "accion": "proponer_mezcla",
  "cubo_a": "cubo_7f3a2c",
  "cubo_b": "cubo_b91d04",
  "lente": "Contagio Social"
}
```

Sin un par concreto, manda `n` (3 por defecto, máximo 20) y, si quieres forzar un lado, `atomo`.

**`guardar_gelatina`**

```json
{
  "accion": "guardar_gelatina",
  "cubo_a": "cubo_7f3a2c",
  "cubo_b": "cubo_b91d04",
  "lente": "Contagio Social",
  "titulo": "La norma visible vende más que el descuento",
  "datos": {
    "insight": "Cuando la compra se ve, la norma del grupo pesa más que el precio.",
    "tabla_fusion": [
      {
        "a": "cubo_7f3a2c",
        "b": "cubo_b91d04",
        "lectura": "La prueba social funciona si el grupo es el del comprador y la conducta queda a la vista."
      }
    ],
    "puntaje": {
      "desatencion": 4,
      "asimetria": 3,
      "costo_entrada": 4,
      "defendibilidad": 3,
      "velocidad": 4
    }
  }
}
```

**`guardar_molecula`**

```json
{
  "accion": "guardar_molecula",
  "titulo": "Hábito en grupo, no en solitario",
  "datos": {
    "cubos_a": ["cubo_7f3a2c"],
    "cubos_b": ["cubo_b91d04"],
    "producto": "Suscripción mensual de recordatorios de hábito con panel del grupo",
    "cliente_ideal": "Equipos de 10 a 50 personas en empresas de servicios que ya pagan bienestar",
    "posicionamiento": "El hábito se sostiene en el grupo, no en la fuerza de voluntad",
    "precio": "12 USD por persona al mes, con facturación anual",
    "canales": ["LinkedIn", "boletín propio", "webinars con clientes"],
    "loop_crecimiento": "Cada equipo invita a otro para desbloquear el panel comparativo",
    "plan_30_60_90": "30 días: piloto con tres equipos. 60: panel comparativo. 90: precio anual",
    "north_star": "Equipos con cuatro semanas seguidas de registro",
    "senal_temprana": "Dos de tres pilotos renuevan sin descuento",
    "guardarrail": "Ninguna métrica individual se muestra a la empresa",
    "experimento_umbral": "Correo con la norma del grupo contra el actual: 15% más de registro",
    "regla_parada": "Si el registro cae por debajo del 20% dos semanas, se detiene el piloto",
    "riesgos": "La comparación entre pares puede desmotivar a quien va atrás",
    "estado_del_arte": "Los metaanálisis muestran efectos pequeños y sensibles al contexto"
  }
}
```

Los catorce campos de `datos` son obligatorios: si falta uno, vuelve en `faltan`.

**`calificar`**

```json
{
  "accion": "calificar",
  "id": "gelatina_3c81be",
  "nota": 4,
  "evaluador": "Ana"
}
```

**`iac`**

```json
{
  "accion": "iac"
}
```

`datos` y `cubos` también se aceptan como texto JSON, por si el arnés manda todo como texto.

## The cube, the gelatina, the molecule

Three words carry the whole method, and the skill uses them in one sense each.

- **Cube**: one concept with one source. Marketing and consumer psychology arrive loaded; any other domain is one load away.
- **Gelatina**: two cubes from different domains, read through a **lens**. The default lens is disruptive innovation; social contagion is the one to use for campaigns.
- **Molecule**: the same number of cubes from each of two domains, turned into a specified product: positioning, price, channels, a 30/60/90 plan, a north star, a kill rule.

What separates a gelatina from a thesaurus entry is the score. It is rated out of 25 across five criteria (attention cost, asymmetry, cost of entry, defensibility, speed), and that score comes from the same [model](https://www.aihero.dev/ai-coding-dictionary/model) that wrote the mix. So the skill always asks you for a rating from 1 to 5, and your ratings are what calibrate its own index of how well its scoring tracks yours. A pair already mixed with that lens comes back as a repetition, not a new gelatina, and an insight that can be quoted from one of the two cubes is rejected.

## Common questions

**Does it need n8n?**
No. The workflows are one implementation of the contract in `HERRAMIENTA.md`; anything that exposes the same nine actions and stores the same rows behaves identically. n8n is simply where the reference implementation lives, along with the seed catalog of 25 sourced cubes.

**Why is the output in Spanish?**
Because the campaigns ship in Spanish, and the vocabulary is Spanish: a *cubo*, a *gelatina*, a *molécula*. Keeping the instructions in the language of the deliverable stops those terms drifting in translation. This page is in English because the rest of the docs are.

## It's working if

- It asks for the five-line brief (brand, offer, customer, measurable goal, budget) before proposing anything.
- Every claim in a campaign arrives with the source of the cube behind it, and a missing proof turns into a request rather than a statistic.
- A gelatina comes back with its total out of 25 and a request for your rating from 1 to 5.
- It refuses a second mixture of the same pair under the same lens.
- The campaign ends with one metric, one comparison group, a threshold and a stop rule.
- With the tool unavailable, it says so instead of inventing cubes.

## Where it fits

A **reach-for-it-anytime standalone**, off the engineering flow: nothing else in the set calls it, and it calls nothing else. Its nearest neighbours are [research](https://aihero.dev/skills-research), which produces the cited material a cube needs, and [grill-me](https://aihero.dev/skills-grill-me), which settles the brief when the campaign goal is still fuzzy. When you are unsure which entry point fits, [ask-matt](https://aihero.dev/skills-ask-matt) routes you.
