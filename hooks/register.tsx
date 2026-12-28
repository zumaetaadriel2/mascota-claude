import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Vista } from '../types'
import {
  AIRE,
  GRUPOS,
  LIMITES,
  elegirFrase,
  limpiar,
  llano,
  momentoReal,
  partir,
  revisar,
} from './nucleo'
import type { Frases, Grupo, Mascota, Momento } from './nucleo'

const POR_DEFECTO = 'schnauzer'
const GLOBO_MS = 8_000
const PRIMER_COMENTARIO_MS = 20_000
const ENTRE_COMENTARIOS_MS = 120_000
const ENTRE_ERRORES_MS = 20_000
/** Sin toques durante este tiempo, se da por terminada la racha. */
const PAUSA_MIMOS_MS = 1_200
const TOQUES_PARA_HABLAR = 3
const MAX_FRASES_PROPIAS = 50
/** Con un chat más angosto que esto, la mascota taparía la conversación. */
const MIN_COLUMNAS_CHAT = 60

const vista = atom({ plugin: 'mascota-ascii', key: 'vista' } as const, null, { shape: 'vista-2' })

/** Lo que se recuerda entre sesiones. */
type Ajustes = {
  id: string
  nombres: Record<string, string>
  frases: Record<string, Frases>
  silenciada: boolean
  oculta: boolean
  mimos: number
}

const AJUSTES_INICIALES: Ajustes = {
  id: POR_DEFECTO,
  nombres: {},
  frases: {},
  silenciada: false,
  oculta: false,
  mimos: 0,
}

type Cancelable = { cancel: () => void }

let mascotas = new Map<string, Mascota>()
let problemas: string[] = []
let ajustes = AJUSTES_INICIALES
let anterior: string | null = null
let ultimoError = -ENTRE_ERRORES_MS
let mimosSesion = 0
let mimosSinGuardar = 0
let racha = 0
let pausa: Cancelable | undefined
let borrado: Cancelable | undefined
let comentario: Cancelable | undefined
let noCabe = false
let agachada = false

const actual = (): Mascota | undefined => mascotas.get(ajustes.id) ?? mascotas.get(POR_DEFECTO)
const nombreDe = (m: Mascota) => ajustes.nombres[m.id] ?? m.nombre
const contarMimos = () => {
  const total = ajustes.mimos + mimosSinGuardar
  return total === 1 ? '1 mimo' : `${total} mimos`
}

// ---------- archivos y ajustes ----------

async function carpetaPropia($: EngineInterface): Promise<string | null> {
  const config = await $.env.get('CLAUDE_CONFIG_DIR')
  if (config) return `${config}/mascotas`
  const casa = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
  return casa ? `${casa}/.claude/mascotas` : null
}

async function cargarMascotas($: EngineInterface) {
  const encontradas = new Map<string, Mascota>()
  const malas: string[] = []

  // Las propias van al final: con el mismo nombre de archivo, ganan.
  for (const carpeta of [`${$.plugin.root}/mascotas`, await carpetaPropia($)]) {
    if (carpeta === null) continue
    const entradas = await $.fs.list(carpeta).catch(() => [])

    for (const entrada of entradas) {
      if (entrada.kind !== 'file' || !entrada.name.endsWith('.json')) continue
      const id = entrada.name.slice(0, -'.json'.length)
      try {
        const dato: unknown = JSON.parse(await $.fs.read(`${carpeta}/${entrada.name}`))
        const fallas = revisar(id, dato)
        if (fallas.length === 0) encontradas.set(id, { ...(dato as Mascota), id })
        else malas.push(...fallas.map(f => `${entrada.name}: ${f}`))
      } catch {
        malas.push(`${entrada.name}: no es un JSON válido o no se pudo leer`)
      }
    }
  }
  mascotas = encontradas
  problemas = malas
}

async function leerAjustes($: EngineInterface) {
  const guardado = (await $.store.get('ajustes')) as Partial<Ajustes> | undefined
  ajustes = { ...AJUSTES_INICIALES, ...guardado }
}

/** Varias sesiones comparten los ajustes: se relee y se reintenta antes de escribir. */
async function guardar($: EngineInterface, cambio: (a: Ajustes) => Ajustes) {
  for (let intento = 0; intento < 4; intento += 1) {
    const { value, version } = await $.store.get('ajustes', { isVersioned: true })
    const nuevo = cambio({ ...AJUSTES_INICIALES, ...(value as Partial<Ajustes> | undefined) })
    const { isSet } = await $.store.set('ajustes', nuevo, { ifVersion: version })
    if (isSet) {
      ajustes = nuevo
      return
    }
  }
  throw new Error('Otra sesión está guardando los ajustes. Inténtalo de nuevo.')
}

// ---------- pantalla ----------

async function mostrar($: EngineInterface) {
  const m = actual()
  await update($, vista, (antes): Vista | null =>
    m === undefined
      ? null
      : {
          id: m.id,
          nombre: nombreDe(m),
          cuadros: m.cuadros,
          ...(m.color !== undefined && { color: m.color }),
          tenues: m.tenues ?? '',
          oculta: ajustes.oculta,
          frase: antes?.id === m.id && !ajustes.silenciada ? antes.frase : null,
          mimos: mimosSesion,
          agachada,
        },
  )
}

async function ponerFrase($: EngineInterface, frase: string | null) {
  await update($, vista, v => (v === null ? null : { ...v, frase }))
}

async function hablar($: EngineInterface, momento: Momento) {
  const m = actual()
  if (m === undefined || ajustes.silenciada || ajustes.oculta) return

  const hora = new Date(await $.clock.now()).getHours()
  const frase = elegirFrase(
    [m.frases, ajustes.frases[m.id] ?? {}],
    momentoReal(momento, hora, Math.random()),
    anterior,
    Math.random(),
  )
  if (frase === null) return

  anterior = frase
  borrado?.cancel()
  await ponerFrase($, frase)
  borrado = $.clock.after(GLOBO_MS, () => ponerFrase($, null))
}

/** Cada toque saca corazones; la frase espera a que la persona termine. */
async function mimar($: EngineInterface) {
  mimosSesion += 1
  mimosSinGuardar += 1
  racha += 1
  pausa?.cancel()
  pausa = $.clock.after(PAUSA_MIMOS_MS, () => terminarMimos($))

  // Tocarla cierra el globo: deja el sitio a los corazones.
  borrado?.cancel()
  await update($, vista, v => (v === null ? null : { ...v, mimos: mimosSesion, frase: null }))
}

/** Al parar: dice algo si fueron varios toques y los guarda en una sola escritura. */
async function terminarMimos($: EngineInterface) {
  const fueronVarios = racha >= TOQUES_PARA_HABLAR
  racha = 0
  if (fueronVarios) await hablar($, 'clic')

  const cuantos = mimosSinGuardar
  await guardar($, a => ({ ...a, mimos: a.mimos + cuantos }))
  mimosSinGuardar -= cuantos
}

function comentarLuego($: EngineInterface, ms: number) {
  comentario?.cancel()
  comentario = $.clock.after(ms, async () => {
    await hablar($, 'trabajando')
    comentarLuego($, ENTRE_COMENTARIOS_MS)
  })
}

// ---------- /mascota ----------

const AYUDA = [
  '/mascota lista                     ver todas',
  '/mascota elegir gato               cambiar de mascota',
  '/mascota nombre Rocky              cambiarle el nombre (sin nombre: vuelve al original)',
  '/mascota frase fin ¡Bravazo!       agregar una frase para un momento',
  '/mascota frases                    ver tus frases',
  '/mascota borrar 2                  borrar tu frase n.º 2',
  '/mascota silenciar | hablar        quitar o devolver el globo',
  '/mascota ocultar | mostrar         quitarla o devolverla a la pantalla',
  '/mascota acariciar                 lo mismo que hacerle clic',
  '/mascota recargar                  leer de nuevo los archivos y revisarlos',
  '',
  `Momentos para «frase»: ${GRUPOS.join(', ')}.`,
  'Para crear una mascota nueva con ayuda de Claude: /mascota-ascii:crear-mascota',
].join('\n')

const listaFrases = (id: string): { grupo: Grupo; texto: string }[] =>
  GRUPOS.flatMap(grupo =>
    (ajustes.frases[id]?.[grupo] ?? []).map(texto => ({ grupo, texto })),
  )

function buscar(texto: string): Mascota | undefined {
  const t = llano(texto)
  if (t === '') return undefined
  const todas = [...mascotas.values()]
  return (
    todas.find(m => m.id === t) ??
    todas.find(m => llano(nombreDe(m)) === t || llano(m.nombre) === t || llano(m.especie) === t)
  )
}

async function elegir($: EngineInterface, m: Mascota): Promise<string> {
  await guardar($, a => ({ ...a, id: m.id, oculta: false }))
  await mostrar($)
  await hablar($, 'inicio')
  return `Ahora te acompaña ${nombreDe(m)} (${m.especie}).`
}

async function responder($: EngineInterface, args: string): Promise<string> {
  const [, orden = '', resto = ''] = /^\s*(\S*)\s*([\s\S]*)$/.exec(args) ?? []
  const m = actual()
  if (m === undefined && llano(orden) !== 'recargar') {
    return 'No encontré ninguna mascota válida. Prueba con /mascota recargar.'
  }

  switch (llano(orden)) {
    case '': {
      const estado = [
        ajustes.oculta ? 'oculta' : 'visible',
        ajustes.silenciada ? 'en silencio' : 'con globo',
      ].join(', ')
      return [
        `${nombreDe(m!)} · ${m!.especie} · ${estado} · ${contarMimos()}`,
        ...(noCabe && !ajustes.oculta
          ? ['No la ves porque el chat está muy angosto: ensancha la ventana o achica el panel de al lado.']
          : agachada && !ajustes.oculta
            ? ['Está agachada para no tapar lo que hay en pantalla. Vuelve sola cuando haya sitio.']
            : []),
        '',
        AYUDA,
      ].join('\n')
    }
    case 'ayuda':
      return AYUDA
    case 'lista': {
      const filas = [...mascotas.values()].map(
        x => `${x.id === m!.id ? '*' : ' '} ${x.id.padEnd(14)} ${nombreDe(x)} (${x.especie})`,
      )
      return [...filas, '', 'Cambia con: /mascota elegir <nombre>'].join('\n')
    }
    case 'elegir': {
      const elegida = buscar(resto)
      return elegida
        ? elegir($, elegida)
        : `No conozco a «${limpiar(resto, 30)}». Hay: ${[...mascotas.keys()].join(', ')}.`
    }
    case 'nombre': {
      const nombre = limpiar(resto, LIMITES.nombre)
      await guardar($, a => {
        const { [m!.id]: _, ...otros } = a.nombres
        return { ...a, nombres: nombre === '' ? otros : { ...otros, [m!.id]: nombre } }
      })
      await mostrar($)
      return `Ahora se llama ${nombreDe(m!)}.`
    }
    case 'frase': {
      const [, primera = '', cola = ''] = /^(\S*)\s*([\s\S]*)$/.exec(resto) ?? []
      const grupo = GRUPOS.find(g => g === llano(primera))
      const texto = limpiar(cola, LIMITES.frase + 1)
      if (grupo === undefined || texto === '') {
        return `Escríbelo así: /mascota frase fin ¡Bravazo!\nMomentos: ${GRUPOS.join(', ')}.`
      }
      if (texto.length > LIMITES.frase) {
        return `Muy larga: el máximo es ${LIMITES.frase} caracteres.`
      }
      if (listaFrases(m!.id).length >= MAX_FRASES_PROPIAS) {
        return `Ya tienes ${MAX_FRASES_PROPIAS} frases. Borra una con /mascota borrar <número>.`
      }
      await guardar($, a => {
        const suyas = a.frases[m!.id] ?? {}
        return {
          ...a,
          frases: {
            ...a.frases,
            [m!.id]: { ...suyas, [grupo]: [...(suyas[grupo] ?? []), texto] },
          },
        }
      })
      return `${nombreDe(m!)} aprendió una frase para «${grupo}»: ${texto}`
    }
    case 'frases': {
      const lista = listaFrases(m!.id)
      return lista.length === 0
        ? `Todavía no le enseñaste frases a ${nombreDe(m!)}.`
        : lista.map((f, i) => `${i + 1}. [${f.grupo}] ${f.texto}`).join('\n')
    }
    case 'borrar': {
      const elegida = listaFrases(m!.id)[Number(resto) - 1]
      if (elegida === undefined) return 'Dime el número que sale en /mascota frases.'
      await guardar($, a => {
        const suyas = a.frases[m!.id] ?? {}
        const grupo = [...(suyas[elegida.grupo] ?? [])]
        const donde = grupo.indexOf(elegida.texto)
        if (donde >= 0) grupo.splice(donde, 1)
        return { ...a, frases: { ...a.frases, [m!.id]: { ...suyas, [elegida.grupo]: grupo } } }
      })
      return `Borrada: ${elegida.texto}`
    }
    case 'silenciar':
    case 'hablar': {
      const silenciada = llano(orden) === 'silenciar'
      await guardar($, a => ({ ...a, silenciada }))
      await mostrar($)
      if (!silenciada) await hablar($, 'inicio')
      return silenciada
        ? `${nombreDe(m!)} se queda en silencio. Vuelve con /mascota hablar.`
        : `${nombreDe(m!)} ya puede hablar.`
    }
    case 'ocultar':
    case 'mostrar': {
      const oculta = llano(orden) === 'ocultar'
      await guardar($, a => ({ ...a, oculta }))
      await mostrar($)
      if (!oculta) await hablar($, 'inicio')
      return oculta
        ? `${nombreDe(m!)} se fue a descansar. Vuelve con /mascota mostrar.`
        : `${nombreDe(m!)} está de vuelta.`
    }
    case 'acariciar':
      await mimar($)
      return `${nombreDe(m!)} está feliz. Lleva ${contarMimos()}.`
    case 'recargar': {
      await cargarMascotas($)
      await mostrar($)
      const carpeta = await carpetaPropia($)
      return [
        `${mascotas.size} mascotas listas.`,
        ...(carpeta ? [`Tus mascotas van en: ${carpeta}`] : []),
        ...(problemas.length ? ['', 'Con problemas:', ...problemas.map(p => `- ${p}`)] : []),
      ].join('\n')
    }
    default: {
      const directa = buscar(args)
      return directa
        ? elegir($, directa)
        : `No entendí «${limpiar(args, 30)}».\n\n${AYUDA}`
    }
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'mascota',
      description: 'Elige, nombra, silencia u oculta tu mascota',
      argumentHint: '[lista | elegir | nombre | frase | silenciar | ocultar | ayuda]',
      immediate: true,
    })
    await leerAjustes($)
    await cargarMascotas($)
    await mostrar($)
    await hablar($, 'inicio')

    return next(e)
  })

  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined) comentarLuego($, PRIMER_COMENTARIO_MS)
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const resultado = await next(e)

    if (resultado.isError === true) {
      const ahora = await $.clock.now()
      if (ahora - ultimoError >= ENTRE_ERRORES_MS) {
        ultimoError = ahora
        await hablar($, 'error')
      }
    }
    return resultado
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      comentario?.cancel()
      if (e.reason === 'answer') await hablar($, 'fin')
      else if (e.reason !== 'aborted') await hablar($, 'error')
    }
    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    if (e.element === 'mascota') {
      const aviso = e.data as { mimo?: unknown; agachada?: unknown } | null
      if (agachada !== (aviso?.agachada === true)) {
        agachada = !agachada
        await update($, vista, v => (v === null ? null : { ...v, agachada }))
      }
      if (aviso?.mimo === true) await mimar($)
    }
    return next(e)
  })

  // ---------- dibujo ----------

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const v = await read($, vista)
    if (e.surface === 'mobile' || e.surface === 'vscode') return next(e)
    if (v === null || v.oculta) return next(e)

    const anchoDibujo = v.cuadros[0]?.[0]?.length ?? 0
    // Una fila más que el dibujo: la de los corazones.
    const altoDibujo = (v.cuadros[0]?.length ?? 0) + 1
    const ancho = Math.max(anchoDibujo, v.nombre.length)
    const cabeAlLado = e.props.maxColumns >= ancho
    noCabe =
      !cabeAlLado &&
      (e.props.floatColumns < MIN_COLUMNAS_CHAT || e.props.floatRows < altoDibujo)
    if (noCabe) return next(e)

    const { Box, Client, Text } = $.ui.resolve(e)
    // Al costado, el globo no pasa del margen. Encima, va más ancho para ser más bajo.
    const anchoMaximo = cabeAlLado
      ? Math.max(16, Math.min(34, e.props.maxColumns))
      : Math.min(46, e.props.floatColumns - anchoDibujo - 4)
    // El borde y el relleno ocupan cuatro columnas y dos filas.
    const lineas = v.frase === null || v.agachada ? [] : partir(v.frase, anchoMaximo - 4)
    const anchoGlobo = Math.max(ancho, ...lineas.map(l => l.length + 4))
    const dibujo = (
      <Client
        key="mascota"
        module="./mascota.tsx"
        width={anchoDibujo}
        height={altoDibujo + AIRE}
        props={{
          cuadros: v.cuadros,
          ...(v.color !== undefined && { color: v.color }),
          tenues: v.tenues,
          mimos: v.mimos,
          globoEncima: cabeAlLado && lineas.length > 0,
          lugar: cabeAlLado ? 'lado' : 'encima',
          columnas: e.props.floatColumns,
        }}
      />
    )

    const globo = lineas.length > 0 && (
      <Client
        key="globo"
        module="./globo.tsx"
        width={anchoGlobo}
        height={lineas.length + (cabeAlLado ? 3 : 2)}
        props={{ lineas, punta: cabeAlLado ? anchoGlobo - Math.ceil(ancho / 2) : null }}
      />
    )

    // Chat angosto: se para encima del mensaje, a la derecha, con el globo al costado
    // y sin nombre, para tapar lo menos posible. La celda no ocupa ancho.
    if (!cabeAlLado) {
      return (
        <Box width={0} height={1}>
          <Box position="absolute" anchor="above" right={0} gap={1} alignItems="flex-end">
            {globo}
            {dibujo}
          </Box>
        </Box>
      )
    }

    // La celda reserva el ancho; todo lo demás flota hacia arriba desde su base.
    return (
      <Box width={ancho} height={1}>
        <Box
          position="absolute"
          bottom={0}
          right={0}
          width={ancho}
          flexDirection="column"
          alignItems="center"
        >
          {dibujo}
          <Text dimColor>{v.nombre}</Text>
        </Box>
        {/* El globo va aparte: su punta cae en la fila de corazones, sobre la cabeza. */}
        {globo && (
          <Box position="absolute" bottom={altoDibujo} right={0}>
            {globo}
          </Box>
        )}
      </Box>
    )
  })

  // Donde no existe el espacio junto al mensaje (terminal clásica, VS Code, celular),
  // la mascota va en la franja de arriba, sin animación y con un botón.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const sinEspacioAlLado =
      e.surface === 'vscode' ||
      e.surface === 'mobile' ||
      (e.surface === 'terminal' && e.viewport?.isFullscreen === false)
    const v = await read($, vista)
    if (!sinEspacioAlLado || v === null || v.oculta || e.props.hasSurvey) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e)
    const filas = v.cuadros[0] ?? []
    if (e.props.maxRows < filas.length || e.props.bodyColumns < 40) return next(e)

    return (
      <Box gap={2} alignItems="flex-end">
        <Box mono flexDirection="column">
          {filas.map(fila => (
            <Text {...(v.color !== undefined && { color: v.color })}>{fila}</Text>
          ))}
        </Box>
        <Box flexDirection="column" flexShrink={1}>
          {v.frase !== null && <Text>{v.frase}</Text>}
          <Box gap={1}>
            <Text dimColor>{v.nombre}</Text>
            <Button key="mimo" label="Acariciar" onPress={() => mimar($)} />
          </Box>
        </Box>
      </Box>
    )
  })

  on('command.run', { command: 'mascota' }, async ($, e) => ({
    text: await responder($, e.args),
    // El modelo no lee esta respuesta: usar /mascota no gasta el plan.
    isTextDisplayOnly: true,
  }))
}
