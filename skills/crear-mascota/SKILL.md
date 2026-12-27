---
name: crear-mascota
description: Crea o modifica una mascota ASCII para el plugin mascota-ascii (dibujo con parpadeo, nombre y frases en español). Úsala cuando alguien pida su propia mascota, dibujar a su perro, gato u otro animal o personaje, o arreglar una que salió desalineada.
---

# Crear una mascota

El resultado es **un solo archivo JSON**. No cambies el código del plugin.

## 1. Pregunta lo mínimo

En un solo mensaje, y solo lo que la persona no haya dicho ya:

- Qué animal o personaje es y qué rasgos lo hacen reconocible (orejas, barba, manchas…).
- Cómo se llama.
- Qué personalidad tiene (dormilón, dramático, presumido…).

Si comparte una foto de su mascota, saca los rasgos de ahí. Si pide un personaje de una
película, serie, juego o marca, propón uno original con la misma idea: el plugin es público.

## 2. Dibuja

Mira `${CLAUDE_PLUGIN_ROOT}/mascotas/schnauzer.json` como modelo. Reglas del dibujo:

- Solo caracteres ASCII del teclado inglés: sin tildes, emojis ni bloques.
- Como máximo 22 columnas por 10 filas. Lo ideal es 11 × 6.
- Todas las filas de todos los cuadros miden **exactamente lo mismo**: completa con espacios a la derecha.
- 3 cuadros: normal, parpadeo (ojos `-`) y gesto feliz (ojos `^`, lengua o cola). El gesto sale al hacer clic. Dos cuadros también valen.
- Entre cuadros cambia solo lo que se mueve. Si cambia el contorno, la mascota tiembla.
- En JSON, `\` se escribe `\\` y `"` se escribe `\"`. Cuenta el largo **sin** contar esos escapes.

Muestra los tres cuadros en un bloque de código y espera el visto bueno antes de seguir.

## 3. Escribe las frases

Mínimo 3 por momento, de hasta 90 caracteres, con la voz del personaje:

| Momento | Cuándo sale |
| --- | --- |
| `inicio` | al abrir la sesión |
| `trabajando` | mientras Claude trabaja |
| `fin` | al terminar un turno |
| `error` | cuando falla una herramienta |
| `noche` | de 10 p. m. a 6 a. m. |
| `clic` | tras varios clics seguidos (de 4 a 7) |
| `cualquiera` | opcional: en todo momento |

Humor corto y amable, en el español de la persona. Nada de insultos, política ni burlas a grupos.

## 4. Guarda

```json
{
  "nombre": "Rocky",
  "especie": "Bulldog",
  "autor": "usuario-de-github",
  "color": "#b08850",
  "tenues": "~",
  "cuadros": [["fila 1", "fila 2"], ["…"], ["…"]],
  "frases": { "inicio": ["…"], "trabajando": ["…"], "fin": ["…"], "error": ["…"], "noche": ["…"], "clic": ["…"] }
}
```

`autor`, `color` y `tenues` son opcionales. `color` debe leerse sobre fondo claro y oscuro.
`tenues` son los caracteres que se pintan más claros. No pongas en `autor` un dato que la persona no te dio.

Guárdalo en la carpeta personal, para que sobreviva a las actualizaciones:
`<configuración de Claude>/mascotas/<id>.json`, que normalmente es `~/.claude/mascotas/`
(o `$CLAUDE_CONFIG_DIR/mascotas/`). El `<id>` lleva minúsculas sin tilde, números y guiones.
Si ya existe un archivo con ese nombre, pregunta antes de reemplazarlo.

## 5. Revisa

Con Node 22.18 o superior:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/validar.mjs" "<ruta del archivo>"
```

Corrige lo que indique y repite hasta que diga `bien`. Si no hay Node, sigue al paso 6:
`/mascota recargar` hace la misma revisión.

## 6. Entrega

Pide a la persona que escriba estos dos comandos, porque tú no puedes ejecutarlos:

```
/mascota recargar
/mascota elegir <id>
```

Si quiere compartirla con todos, indícale `CONTRIBUTING.md` del repositorio.
