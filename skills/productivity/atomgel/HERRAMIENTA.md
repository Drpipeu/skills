# La herramienta `atomgel`

El contrato de la memoria. Una llamada hace una acción. Envía `accion` y solo los campos de esa acción; los que sobran se ignoran.

## Campos de entrada

| Campo | Tipo | Lo usan |
| --- | --- | --- |
| `accion` | texto | todas |
| `consulta` | texto | `buscar_cubos` |
| `atomo` | texto | `buscar_cubos`, `proponer_mezcla`, `alimentar` |
| `titulo` | texto | `alimentar`, `guardar_gelatina`, `guardar_molecula` |
| `texto` | texto | `alimentar` |
| `fuente` | texto | `alimentar` |
| `cubos` | lista | `alimentar` (hasta 50) |
| `cubo_a`, `cubo_b` | id | `proponer_mezcla`, `guardar_gelatina` |
| `lente` | texto | `proponer_mezcla`, `guardar_gelatina` |
| `datos` | objeto | `guardar_gelatina`, `guardar_molecula` |
| `id` | texto | `ver`, `calificar` |
| `nota` | entero de 1 a 5 | `calificar` |
| `evaluador` | texto | `calificar` |
| `n` | entero de 1 a 20 | `buscar_cubos`, `proponer_mezcla` |

`datos` y `cubos` también se aceptan como texto JSON, por si el arnés manda todo como texto.

## Cómo llega la respuesta

`{ respuesta: { ok: true, ... } }` cuando la acción se hizo, y `{ respuesta: { ok: false, error, faltan?, ... } }` cuando no. Con `ok: false`, lee `faltan` y `error`, corrige y reintenta. Dos intentos como máximo, después cuéntale a la persona qué falta.

## Las nueve acciones

### `listar_atomos`

Sin más campos. Devuelve los `atomos` con su número de cubos, de más a menos, y los totales de `gelatinas`, `moleculas` y `calificaciones`. Empieza por aquí cuando no sepas qué hay.

### `buscar_cubos`

- `consulta`: se compara palabra por palabra contra el título, el átomo y el texto.
- `atomo`: filtro exacto, opcional.
- `n`: cuántos devolver, 10 por defecto.

Devuelve `total` y `cubos` con `id`, `atomo`, `titulo`, `nivel` y una `sintesis` cortada a 160 caracteres. La síntesis sirve para elegir; el texto completo se pide con `ver`.

### `ver`

- `id` de un cubo o de una molécula.

Devuelve el `objeto` completo, con su texto y su `fuente`, y sus `calificaciones`. Si el id no existe, `ok: false` con una `sugerencia`: los ids reales salen de `buscar_cubos`.

### `alimentar`

- Un cubo: `titulo`, `texto`, `atomo` y `fuente`.
- Varios: `cubos` con esa misma forma por cada uno, hasta 50.

Rechaza un cubo cuando falta un campo, cuando el texto tiene menos de 6 palabras, cuando el mismo DOI ya está en ese átomo, o cuando se parece demasiado a un cubo existente (solapamiento de palabras de 0,85 o más). Devuelve `guardados` y `rechazados` con el motivo de cada rechazo, y `ok: true` solo si guardó al menos uno.

La fuente se escribe completa y con su enlace. Un cubo sin fuente no entra, y una norma lleva su fecha para que se pueda verificar antes de publicar.

### `proponer_mezcla`

- Un par concreto: `cubo_a` y `cubo_b`.
- Pares a elección de la herramienta: `n` (3 por defecto, máximo 20) y `atomo` opcional para forzar uno de los dos lados.
- `lente` opcional; por defecto "Innovación Disruptiva".

Cada propuesta trae los dos cubos completos, con texto y fuente, un `conector` y, cuando la eligió la herramienta, su `afinidad`. El conector dice cuánto se solapan los textos, qué términos comparten, cuánto aporta cada lado por su cuenta y si esa mezcla ya existe con ese lente.

No propone ni guarda una mezcla cuando: es el mismo cubo, los dos son del mismo átomo, uno es ancestro del otro, o la mezcla pasaría del nivel 4. Si el par ya existe con ese lente, devuelve `repetida: true` con la gelatina existente: no la repitas, trabaja sobre esa.

### `guardar_gelatina`

- `cubo_a`, `cubo_b`, `lente` y `titulo`.
- `datos` con `insight`, `tabla_fusion` (lista de `{a, b, lectura}`) y `puntaje` con los cinco criterios de 0 a 5: `desatencion`, `asimetria`, `costo_entrada`, `defendibilidad`, `velocidad`.

Rechaza si falta un campo, si un puntaje no es un número de 0 a 5, si el insight está copiado de uno de los dos cubos, si un lado no aporta nada exclusivo, o si la mezcla ya existe con ese lente.

Devuelve el `id`, el `total_sobre_25`, el `nivel` y la `clase`: 20 o más es disrupción fuerte, 14 o más prometedora, menos que eso sostenida. El aviso de la respuesta importa: el puntaje lo puso el mismo modelo que escribió la gelatina.

### `guardar_molecula`

- `titulo`.
- `datos` con `cubos_a` y `cubos_b`: la misma cantidad de ids de cada lado, al menos uno, cada lado de un solo átomo y los dos átomos distintos.
- Y estos catorce campos, todos obligatorios: `producto`, `cliente_ideal`, `posicionamiento`, `precio`, `canales`, `loop_crecimiento`, `plan_30_60_90`, `north_star`, `senal_temprana`, `guardarrail`, `experimento_umbral`, `regla_parada`, `riesgos`, `estado_del_arte`.

Sin esos catorce campos lo que hay es una gelatina, no una molécula: la herramienta lo rechaza y los lista en `faltan`. Devuelve el `id`, la `k` y el aviso de que precio, demanda y plan son supuestos hasta validarlos con un cliente.

### `calificar`

- `id` de una gelatina o de una molécula. Un cubo suelto no se califica.
- `nota`, entero de 1 a 5, y `evaluador`.

La nota la pone una persona, nunca tú. Devuelve `cubos_actualizados`: la nota también mueve la estimación de los cubos que la sostienen.

### `iac`

Sin más campos. Devuelve el índice de avance del conocimiento sobre 100, con sus cuatro componentes sobre 25:

- `cobertura`: qué tan repartido está el conocimiento entre átomos.
- `exploracion`: pares ya probados sobre pares posibles.
- `certeza`: cuánta evidencia sostiene lo que ya está guardado.
- `calibracion`: qué tanto acierta el puntaje automático contra las notas humanas.

Trae además `pares`, `gelatinas_calificadas` y `atomos_menos_alimentados`. Úsalo para decidir el siguiente paso: alimentar el átomo más flojo o probar pares nuevos.

## Acción desconocida

Devuelve `ok: false` con la lista de `acciones_validas`. Revisa cómo se escribió `accion` antes de reintentar.
