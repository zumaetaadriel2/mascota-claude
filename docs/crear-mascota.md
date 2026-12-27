# Crear tu mascota a mano

Agregar una mascota es agregar **un archivo JSON**. No hay que tocar código ni gastar tu plan.

> ¿Prefieres ayuda? Escribe `/mascota-ascii:crear-mascota` y Claude la dibuja contigo.
> Esa skill sí usa el modelo, solo mientras la creas.

## Paso a paso

1. Crea la carpeta `mascotas` dentro de tu configuración de Claude:
   - Windows: `C:\Users\TU_USUARIO\.claude\mascotas`
   - macOS y Linux: `~/.claude/mascotas`
2. Copia ahí cualquier archivo de [`mascotas/`](../mascotas) y cámbiale el nombre, por ejemplo `rocky.json`.
   Usa minúsculas sin tilde, números y guiones.
3. Cambia el nombre, el dibujo y las frases.
4. En Claude Code escribe `/mascota recargar`. Si algo está mal, te dice qué y en qué fila.
5. Escribe `/mascota elegir rocky`.

Tus archivos viven fuera del plugin, así que no se pierden al actualizarlo. Si usas el mismo
nombre de archivo que una mascota incluida, gana la tuya.

## Campos

| Campo | Obligatorio | Qué es |
| --- | --- | --- |
| `nombre` | sí | Hasta 20 caracteres. Se ve debajo del dibujo. |
| `especie` | sí | «Gato», «Robot»… |
| `cuadros` | sí | 2 o 3 dibujos: normal, parpadeo y gesto al hacerle clic. |
| `frases` | sí | Al menos una por momento, de hasta 90 caracteres. |
| `color` | no | Hexadecimal, como `"#b5702c"`. Sin él usa el color del texto. |
| `tenues` | no | Caracteres que se pintan más claros. En Arghos, `%{}`: cejas y barba. |
| `autor` | no | Tu usuario de GitHub. |

Momentos: `inicio`, `trabajando`, `fin`, `error`, `noche` (10 p. m. a 6 a. m.) y `clic` (al parar, tras 3 o más toques seguidos).
También puedes agregar `cualquiera`, con frases que sirven en todo momento.

## Reglas del dibujo

- Solo ASCII: letras, números y símbolos del teclado inglés. Los emojis y las tildes descuadran.
- Máximo 22 columnas por 10 filas.
- Todas las filas miden lo mismo. Completa con espacios a la derecha.
- En JSON la barra `\` se escribe `\\` y la comilla `"` se escribe `\"`.

Ejemplo mínimo:

```json
{
  "nombre": "Bolita",
  "especie": "Hámster",
  "cuadros": [
    ["(\\_/)", "(o.o)", "(___)"],
    ["(\\_/)", "(-.-)", "(___)"]
  ],
  "frases": {
    "inicio": ["¡Llegué rodando!"],
    "trabajando": ["Doy vueltas en mi rueda."],
    "fin": ["¡Listo!"],
    "error": ["Uy, se trabó la rueda."],
    "noche": ["De noche es cuando más corro."],
    "clic": ["¡Cosquillas!"]
  }
}
```
