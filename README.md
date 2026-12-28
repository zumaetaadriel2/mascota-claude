# Mascota ASCII para Claude Code

Una mascota que vive junto a tu mensaje, parpadea y suelta frases cortas en español mientras
programas. Por defecto te acompaña **Arghos**, un schnauzer miniatura.

```text
      .--------------------------.
      | ¡Listo el pollo!         |
      | ¿Y mi galleta?           |
      '--------------------------'
                       v
                  ,-._____,-.
                  \_/%% %%\_/
                    | o o |
                   {{{ @ }}}
                    {{{|}}}
                    /|"""|\
                   (_|___|_)~
                     Arghos
```

- **11 mascotas:** schnauzer, salchicha, pug, chihuahua, labradora, gato, conejo, loro, cuy, robot y mago. Míralas en la [galería](docs/galeria.md).
- **Reacciona al clic:** suben dos corazones por cada toque, hace un gesto y cuenta tus mimos. Si le das 3 o más toques seguidos, te dice algo cuando paras.
- **Se mueve sola:** salta cuando abres o achicas un panel, y se agacha si taparía el texto. Vuelve cuando hay sitio.
- **Habla según el momento:** al empezar, mientras Claude trabaja, al terminar, con los errores y de noche.
- **No gasta tu plan:** las frases salen de archivos locales, sin llamar al modelo y sin internet.
- **Puedes crear la tuya** con un solo archivo JSON.

## Instalación

Necesitas Claude Code **2.1.358 o superior**, la versión con la que se probó.
Revisa la tuya con `claude --version` y actualiza con `claude update`.

**En la terminal**, dentro de Claude Code:

```
/plugin install mascota-ascii --marketplace zumaetaadriel2/mascota-claude
```

Responde `y` para agregar el origen y elige el alcance de usuario (*user*).

**Desde PowerShell o tu shell:**

```
claude plugin install mascota-ascii --marketplace zumaetaadriel2/mascota-claude
```

**En la app de escritorio:** botón **+** junto al mensaje → **Plugins** → **Add marketplace** →
`zumaetaadriel2/mascota-claude` → **Add plugin**. Si no aparece, abre una sesión nueva.

## Uso

Hazle clic a tu mascota o usa `/mascota`:

| Comando | Qué hace |
| --- | --- |
| `/mascota` | Muestra su estado y la ayuda |
| `/mascota lista` | Muestra todas las mascotas |
| `/mascota elegir gato` | Cambia de mascota (también sirve `/mascota gato`) |
| `/mascota nombre Rocky` | Le cambia el nombre; sin nombre, vuelve al original |
| `/mascota frase fin ¡Bravazo!` | Le enseña una frase para un momento |
| `/mascota frases` | Muestra las frases que le enseñaste |
| `/mascota borrar 2` | Borra tu frase n.º 2 |
| `/mascota silenciar` · `hablar` | Quita o devuelve el globo |
| `/mascota ocultar` · `mostrar` | La quita o la devuelve a la pantalla |
| `/mascota acariciar` | Lo mismo que hacerle clic |
| `/mascota recargar` | Lee de nuevo los archivos y avisa si alguno tiene errores |

Momentos para `frase`: `inicio`, `trabajando`, `fin`, `error`, `noche`, `clic` y `cualquiera`.
Tu elección, los nombres, las frases y los mimos se guardan entre sesiones.

## Crea tu propia mascota

- **Con ayuda de Claude:** escribe `/mascota-ascii:crear-mascota` y cuéntale cómo es. Es lo único
  del plugin que usa el modelo, y solo mientras la creas.
- **A mano y sin gastar nada:** sigue la [guía paso a paso](docs/crear-mascota.md).

¿Quieres que otros la usen? Lee [CONTRIBUTING.md](CONTRIBUTING.md).

## Dónde se ve

| Lugar | Cómo se ve |
| --- | --- |
| App de escritorio, pestaña Code | Animada y con clic: junto al mensaje o, si el chat es angosto, encima |
| Terminal en pantalla completa | Igual que en la app |
| Terminal clásica, VS Code y celular | En una franja sobre el mensaje, sin animación, con el botón **Acariciar** |

## Problemas comunes

- **No la veo:** ensancha el chat o achica el panel de al lado. Con menos de 60 columnas se esconde para no tapar la conversación, y `/mascota` te lo avisa.
- **Solo se asoma o desapareció:** se agachó para no tapar lo que hay en pantalla. Vuelve sola cuando haya sitio.
- **Veo dos mascotas:** la otra es la de Claude Code. Escribe `/buddy` y elige *no buddy* para quitarla.
- **No parpadea ni salta:** pediste menos movimiento en tu sistema. El parpadeo también se detiene si la ventana no está activa.
- **No habla:** usa `/mascota hablar`. El globo tampoco sale mientras haya texto en su sitio: baja hasta el final de la conversación.
- **Mi mascota no aparece en la lista:** usa `/mascota recargar` para ver qué corregir.

## Privacidad

Solo lee sus archivos y tu carpeta `~/.claude/mascotas`, y guarda tus ajustes en tu computadora.
Se entera de *cuándo* empieza, termina o falla algo, pero no guarda ni envía tus mensajes ni tu código.

## Desarrollo

```
claude --plugin-dir .
claude plugin validate .
claude plugin test .
node scripts/validar.mjs
```

| Ruta | Contenido |
| --- | --- |
| `mascotas/` | Una mascota por archivo |
| `hooks/register.tsx` | Momentos, ajustes, dibujo y `/mascota` |
| `hooks/mascota.tsx` | Animación y clic |
| `hooks/globo.tsx` | El globo, que solo sale donde hay sitio |
| `hooks/nucleo.ts` | Reglas puras: revisión, noche y elección de frases |
| `skills/crear-mascota/` | La skill que ayuda a crear mascotas |
| `scripts/` | Revisión de mascotas y generación de la galería |

Los scripts necesitan Node 22.18 o superior; usar el plugin, no.

## Licencia

[MIT](LICENSE). Proyecto de la comunidad, sin relación oficial con Anthropic.
