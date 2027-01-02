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

## Manual verification

The reference implementation answers on the webhook URL of the `AtomGel · Herramienta` workflow: open that workflow in n8n, open its Webhook node, and copy the production URL. One POST carries one action, as JSON, with `accion` plus the fields that action reads. The field-by-field contract is in [HERRAMIENTA.md](https://github.com/mattpocock/skills/blob/main/skills/productivity/atomgel/HERRAMIENTA.md).

```bash
curl -s -X POST "https://<n8n-host>/webhook/<atomgel-path>" \
  -H "Content-Type: application/json" \
  -d '{"accion":"listar_atomos"}'
```

A call that worked answers `{"respuesta":{"ok":true,...}}`. A call that did not answers `ok: false` with `error`, and with `faltan` when a field is missing. Both are the workflow doing its job; only a timeout, a 404 or a 500 means the wiring is wrong.

Run the nine in this order, because each one needs an id the previous one returned.

| Action | Body | What a healthy reply carries |
| --- | --- | --- |
| `listar_atomos` | `{"accion":"listar_atomos"}` | `atomos` with their cube counts, plus `gelatinas`, `moleculas` and `calificaciones`. Empty `atomos` means the catalog was never loaded: run `AtomGel · Cargar catálogo de marketing` once. |
| `buscar_cubos` | `{"accion":"buscar_cubos","consulta":"prueba social","n":5}` | `total`, and `cubos` with `id`, `atomo`, `titulo`, `nivel` and a `sintesis` cut at 160 characters. Add `"atomo":"Marketing"` to test the exact filter. |
| `ver` | `{"accion":"ver","id":"<cubo del paso anterior>"}` | `objeto` with its full `texto` and `fuente`, plus its `calificaciones`. An invented id answers `ok: false` with a `sugerencia`, which is the negative case worth checking. |
| `alimentar` | `{"accion":"alimentar","titulo":"...","texto":"...","atomo":"Marketing","fuente":"..."}` | `guardados` and `rechazados` with a reason each, and `ok: true` only when at least one cube landed. A five-word `texto`, or one with no `fuente`, has to come back in `rechazados`. |
| `proponer_mezcla` | `{"accion":"proponer_mezcla","cubo_a":"<id>","cubo_b":"<id>","lente":"Contagio Social"}` | Both cubes complete with text and source, plus a `conector` and, when the pair already exists with that lens, `repetida: true` with the gelatina it found. |
| `guardar_gelatina` | `{"accion":"guardar_gelatina","cubo_a":"<id>","cubo_b":"<id>","lente":"Contagio Social","titulo":"...","datos":{"insight":"...","tabla_fusion":[{"a":"...","b":"...","lectura":"..."}],"puntaje":{"desatencion":4,"asimetria":3,"costo_entrada":4,"defendibilidad":3,"velocidad":4}}}` | `id`, `total_sobre_25`, `nivel` and `clase`. An insight copied from one of the two cubes has to be rejected. |
| `guardar_molecula` | `{"accion":"guardar_molecula","titulo":"...","datos":{"cubos_a":["<id>"],"cubos_b":["<id>"],"producto":"...","cliente_ideal":"..."}}` | `id` and `k`, plus the warning that price, demand and plan are assumptions. Send it once with a field missing: `ok: false` and `faltan` must name that field, which is the cheapest check of the fourteen. |
| `calificar` | `{"accion":"calificar","id":"<gelatina o molécula>","nota":4,"evaluador":"<tu nombre>"}` | `cubos_actualizados`. A loose cube id, or a `nota` outside 1 to 5, has to be rejected. |
| `iac` | `{"accion":"iac"}` | The index out of 100, its four components out of 25, `pares`, `gelatinas_calificadas` and `atomos_menos_alimentados`. |

Two things to know before you start. The memory only adds rows and there is no delete action, so a test cube you feed stays: feed something you actually want, or run the checks against a copy of the workflow with its own table. And `calificar` records a person's rating, so give it a real one; the index uses it to calibrate the automatic score.

An unknown action is the one check that touches nothing: `{"accion":"no_existe"}` answers `ok: false` with `acciones_validas`, and that list must hold all nine.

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
