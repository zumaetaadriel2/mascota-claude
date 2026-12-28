import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import {
  AIRE,
  cuantoSeAgacha,
  elegirFrase,
  esNoche,
  limpiar,
  momentoReal,
  partir,
  revisar,
  sitios,
  tramos,
} from './nucleo'

const frases = (x: string) => ({
  inicio: [`${x} inicio`],
  trabajando: [`${x} trabajando`],
  fin: [`${x} fin`],
  error: [`${x} error`],
  noche: [`${x} noche`],
  clic: [`${x} clic`],
})
const ARGHOS = {
  nombre: 'Arghos',
  especie: 'Schnauzer miniatura',
  tenues: '%',
  cuadros: [['%o o%'], ['%- -%'], ['%^ ^%']],
  frases: frases('arghos'),
}
const MICHI = {
  nombre: 'Michi',
  especie: 'Gato',
  cuadros: [['=o.o='], ['=-.-=']],
  frases: frases('michi'),
}
const MEDIODIA = new Date(2026, 0, 15, 12).getTime()
const MEDIANOCHE = new Date(2026, 0, 15, 0).getTime()

/** El mundo de mentira debajo del plugin: archivos, ajustes, reloj y comandos. */
function mundo(on: On, opciones: { ahora?: number; ajustes?: object; rota?: boolean } = {}) {
  const propias: Record<string, string> = opciones.rota ? { 'rota.json': '{ "nombre": "X" }' } : {}
  const delPlugin: Record<string, string> = {
    'schnauzer.json': JSON.stringify(ARGHOS),
    'gato.json': JSON.stringify(MICHI),
  }
  // Windows entrega las rutas con barra invertida.
  const partes = (ruta: string) => ruta.split(/[\\/]/)
  const de = (ruta: string) => (partes(ruta).includes('casa') ? propias : delPlugin)

  on('fs.list', (_, e) => ({
    value: Object.keys(de(String(e.path))).map(name => ({
      name,
      kind: 'file' as const,
      size: 1,
      mtimeMs: 0,
      isLink: false,
    })),
  }))
  on('fs.read', (_, e) => ({ value: de(e.path)[partes(e.path).at(-1)!]! }))
  on('command.register', () => ({ value: { command: 'mascota' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  mock.env(on, { USERPROFILE: '/casa' })
  mock.store(on, opciones.ajustes ? { ajustes: opciones.ajustes } : {})
  return mock.clock(on, { now: opciones.ahora ?? MEDIODIA })
}

const INICIO = { cwd: '/', surface: 'desktop', isInteractive: true } as const
const AL_LADO = {
  plugin: 'mascota-ascii',
  component: 'BesidePrompt',
  props: { maxColumns: 40, floatRows: 30, floatColumns: 100, isWorking: false, view: {} },
} as const
const comando = (args: string) =>
  ({
    command: 'mascota',
    args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: true, columns: 120 },
  }) as const
/** Lo que dice el globo, que espera un momento antes de aparecer. */
async function dicho(ui: { advance: (ms: number) => Promise<void>; find: Function }, text: string) {
  await ui.advance(300)
  if (!(await ui.find({ type: 'Client', key: 'globo' }))) return undefined
  return ui.find({ type: 'Text', text, in: 'globo' })
}
const ORIGEN = { durationMs: 1, isAborted: false, turnId: 't1', answer: '' }

for (const surface of ['desktop', 'terminal'] as const) {
  test(`saluda, dibuja y borra el globo (${surface})`, async ($, on) => {
    const reloj = mundo(on)
    await $.session.start(INICIO)
    const ui = await $.ui.mount({ ...AL_LADO, surface })

    expect(await dicho(ui, 'arghos inicio')).toBeDefined()
    expect(await ui.find({ type: 'Text', text: 'Arghos' })).toBeDefined()
    expect(await ui.find({ in: 'mascota', type: 'Text', text: '%o o%' })).toBeDefined()

    await reloj.advance(8_000)
    expect(await dicho(ui, 'arghos inicio')).toBe(undefined)
    await ui.unmount()
  })

  test(`cada clic saca corazones y habla al terminar los toques (${surface})`, async ($, on) => {
    const escritos: unknown[] = []
    on('store.set', { key: 'ajustes' }, (_, e, next) => {
      escritos.push(e.value)
      return next(e)
    })
    const reloj = mundo(on)
    await $.session.start(INICIO)
    const ui = await $.ui.mount({ ...AL_LADO, surface })

    const tocar = () =>
      ui.pointer({ type: 'down', x: 1, y: 1, button: 'left', in: 'mascota' })
    await tocar()
    await ui.advance(250)
    expect(await ui.find({ in: 'mascota', type: 'Text', text: /<3/ })).toBeDefined()
    expect(await ui.find({ in: 'mascota', type: 'Text', text: '%^ ^%' })).toBeDefined()

    await ui.advance(3_000)
    expect(await ui.find({ in: 'mascota', type: 'Text', text: /<3/ })).toBe(undefined)
    expect((await $.command.run(comando(''))).text).toContain('1 mimo')

    // Un toque suelto no lo hace hablar.
    const dice = () => dicho(ui, 'arghos clic')
    await reloj.advance(1_200)
    expect(await dice()).toBe(undefined)

    // Mientras lo sigan tocando, tampoco; habla recién al parar.
    for (let i = 0; i < 8; i += 1) {
      await tocar()
      await reloj.advance(1_100)
      expect(await dice()).toBe(undefined)
    }
    await reloj.advance(100)
    expect(await dice()).toBeDefined()

    // Cada racha llega al disco en una sola escritura.
    expect(escritos.map(a => (a as { mimos: number }).mimos)).toEqual([1, 9])
    expect((await $.command.run(comando(''))).text).toContain('9 mimos')
    await ui.unmount()
  })

  test(`con el chat angosto se para encima del mensaje (${surface})`, async ($, on) => {
    mundo(on)
    await $.session.start(INICIO)
    const props = { ...AL_LADO.props, maxColumns: 2 }
    const ui = await $.ui.mount({ ...AL_LADO, props, surface })
    expect(await ui.findAll({ type: 'Client', key: 'mascota' })).toHaveLength(1)
    expect(await ui.find({ in: 'mascota', type: 'Text', text: '%o o%' })).toBeDefined()
    expect(await dicho(ui, 'arghos inicio')).toBeDefined()
    expect((await $.command.run(comando(''))).text).not.toContain('ensancha')
    await ui.unmount()
  })
}

test('salta cuando cambia el espacio, y no si se pidió menos movimiento', async ($, on) => {
  mundo(on)
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  const angosto = { ...AL_LADO.props, maxColumns: 2, floatColumns: 80 }
  // Las filas libres sobre la cabeza bajan dos en lo más alto del salto.
  const aire = async () => {
    const caja = await ui.find({ in: 'mascota', type: 'Box' })
    return (caja?.children?.length ?? 0) - 1
  }

  await ui.advance(1_000)
  expect(await aire()).toBe(AIRE + 1)
  await ui.redraw(angosto)
  await ui.advance(100)
  expect(await aire()).toBe(AIRE - 1)
  await ui.advance(1_000)
  expect(await aire()).toBe(AIRE + 1)

  // Un cambio chiquito no lo asusta.
  await ui.redraw({ ...angosto, floatColumns: 82 })
  await ui.advance(100)
  expect(await aire()).toBe(AIRE + 1)

  await ui.setMotionReduced(true)
  await ui.redraw({ ...angosto, floatColumns: 100 })
  await ui.advance(100)
  expect(await aire()).toBe(AIRE + 1)
  await ui.unmount()
})

test('se esconde si taparía algo y vuelve cuando hay sitio', async ($, on) => {
  mundo(on)
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  const dibujo = () => ui.find({ in: 'mascota', type: 'Text', text: '%o o%' })
  const globo = () => dicho(ui, 'arghos inicio')
  await ui.resize({ columns: 5, rows: AIRE + 2, in: 'mascota' })
  expect(await globo()).toBeDefined()

  const texto = { x: 0, y: AIRE + 1, columns: 5, rows: 1, kind: 'conversation' } as const
  await ui.setBeneath([texto], { in: 'mascota' })
  await ui.advance(500)
  expect(await dibujo()).toBe(undefined)
  expect(await globo()).toBe(undefined)
  expect((await $.command.run(comando(''))).text).toContain('agachada')

  await ui.setBeneath([], { in: 'mascota' })
  await ui.advance(500)
  expect(await dibujo()).toBe(undefined)
  await ui.advance(1_000)
  expect(await dibujo()).toBeDefined()
  expect((await $.command.run(comando(''))).text).not.toContain('agachada')
  await ui.unmount()
})

for (const maxColumns of [2, 40]) {
  test(`el globo nunca se encima al texto (${maxColumns} columnas libres)`, async ($, on) => {
    mundo(on)
    await $.session.start(INICIO)
    const props = { ...AL_LADO.props, maxColumns }
    const ui = await $.ui.mount({ ...AL_LADO, props, surface: 'desktop' })
    const globo = () => ui.find({ type: 'Text', text: 'arghos inicio', in: 'globo' })
    await ui.resize({ columns: 17, rows: 4, in: 'globo' })
    await ui.advance(300)
    expect(await globo()).toBeDefined()

    // Llega texto debajo: se quita al instante, sin esperar al reloj.
    const texto = { x: 0, y: 1, columns: 9, rows: 1, kind: 'conversation' } as const
    await ui.setBeneath([texto], { in: 'globo' })
    expect(await globo()).toBe(undefined)
    await ui.advance(1_000)
    expect(await globo()).toBe(undefined)
    expect(await ui.find({ in: 'mascota', type: 'Text', text: '%o o%' })).toBeDefined()

    await ui.setBeneath([], { in: 'globo' })
    await ui.advance(300)
    expect(await globo()).toBeDefined()
    await ui.unmount()
  })
}

test('salen dos corazones por toque, suben y no se enciman al texto', async ($, on) => {
  mundo(on)
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  // En esta mascota angosta cabe un corazón por fila.
  const filas = async () => (await ui.findAll({ in: 'mascota', type: 'Text', text: /<3/ })).length
  const tocar = async (veces: number) => {
    for (let i = 0; i < veces; i += 1) {
      await ui.pointer({ type: 'down', x: 1, y: 3, button: 'left', in: 'mascota' })
    }
  }
  await ui.resize({ columns: 5, rows: AIRE + 2, in: 'mascota' })
  await ui.advance(1_000)
  await tocar(1)
  await ui.advance(1_000)
  expect(await filas()).toBe(2)
  await ui.advance(400)
  expect(await filas()).toBe(0)

  await tocar(2)
  await ui.advance(1_000)
  expect(await filas()).toBe(4)

  const texto = { x: 0, y: 0, columns: 5, rows: AIRE + 1, kind: 'conversation' } as const
  await ui.setBeneath([texto], { in: 'mascota' })
  expect(await filas()).toBe(0)
  expect(await ui.find({ in: 'mascota', type: 'Text', text: '%^ ^%' })).toBeDefined()
  await ui.unmount()
})

test('tocarla cierra el globo, para que no se cruce con los corazones', async ($, on) => {
  const reloj = mundo(on)
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  const corazones = () => ui.find({ in: 'mascota', type: 'Text', text: /<3/ })
  expect(await dicho(ui, 'arghos inicio')).toBeDefined()

  for (let i = 0; i < 6; i += 1) {
    await ui.pointer({ type: 'down', x: 1, y: 5, button: 'left', in: 'mascota' })
  }
  await ui.advance(400)
  expect(await dicho(ui, 'arghos inicio')).toBe(undefined)
  expect(await corazones()).toBeDefined()

  // Al parar vuelve el globo, y los corazones que quedaban le dejan el sitio.
  await reloj.advance(1_200)
  expect(await dicho(ui, 'arghos clic')).toBeDefined()
  expect(await corazones()).toBe(undefined)
  await ui.unmount()
})

test('parpadea, y no lo hace si se pidió menos movimiento', async ($, on) => {
  mundo(on)
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  const cerrados = () => ui.find({ in: 'mascota', type: 'Text', text: '%- -%' })

  await ui.advance(4_000)
  expect(await cerrados()).toBeDefined()
  await ui.advance(250)
  expect(await cerrados()).toBe(undefined)
  await ui.setMotionReduced(true)
  await ui.advance(3_750)
  expect(await cerrados()).toBe(undefined)
  await ui.unmount()
})

test('habla según el momento', async ($, on) => {
  const reloj = mundo(on)
  on('tool.call', () => ({ result: {}, isError: true }) as never)
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  const dice = (text: string) => dicho(ui, text)

  await $.turn.start({ text: 'hola', turnId: 't1' })
  await reloj.advance(20_000)
  expect(await dice('arghos trabajando')).toBeDefined()

  await $.tool.call({ tool: 'Bash', command: 'false' })
  expect(await dice('arghos error')).toBeDefined()

  await $.turn.complete({ ...ORIGEN, reason: 'answer' })
  expect(await dice('arghos fin')).toBeDefined()

  // Terminado el turno, ya no comenta sola.
  await reloj.advance(300_000)
  expect(await dice('arghos trabajando')).toBe(undefined)
  await ui.unmount()
})

test('de noche saluda con sueño', async ($, on) => {
  mundo(on, { ahora: MEDIANOCHE })
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  expect(await dicho(ui, 'arghos noche')).toBeDefined()
  await ui.unmount()
})

test('/mascota cambia, nombra, enseña, silencia y oculta', async ($, on) => {
  mundo(on)
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  const pedir = async (args: string) =>
    (await $.command.run(comando(args))).text ?? ''

  expect(await pedir('lista')).toContain('Michi (Gato)')
  expect(await pedir('elegir michi')).toContain('Michi')
  expect(await ui.find({ in: 'mascota', type: 'Text', text: '=o.o=' })).toBeDefined()

  expect(await pedir('nombre Señor Bigotes')).toBe('Ahora se llama Señor Bigotes.')
  expect(await ui.find({ type: 'Text', text: 'Señor Bigotes' })).toBeDefined()
  expect(await pedir('nombre')).toBe('Ahora se llama Michi.')

  expect(await pedir('frase fin ¡Bravazo!')).toContain('¡Bravazo!')
  expect(await pedir('frases')).toBe('1. [fin] ¡Bravazo!')
  expect(await pedir('borrar 1')).toContain('Borrada')
  expect(await pedir('frase nada')).toContain('Escríbelo así')

  await pedir('silenciar')
  await pedir('acariciar')
  expect(await dicho(ui, 'michi clic')).toBe(undefined)
  await pedir('ocultar')
  expect(await ui.find({ type: 'Client' })).toBe(undefined)
  await pedir('mostrar')
  expect(await ui.find({ type: 'Client' })).toBeDefined()
  expect(await pedir('dragon')).toContain('No entendí')
  await ui.unmount()
})

test('recuerda la elección de otra sesión', async ($, on) => {
  mundo(on, { ajustes: { id: 'gato', nombres: { gato: 'Pelusa' }, silenciada: true } })
  await $.session.start(INICIO)
  const ui = await $.ui.mount({ ...AL_LADO, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Pelusa' })).toBeDefined()
  expect(await dicho(ui, 'michi inicio')).toBe(undefined)
  await ui.unmount()
})

test('una mascota mal hecha se explica y no rompe a las demás', async ($, on) => {
  mundo(on, { rota: true })
  await $.session.start(INICIO)
  const { text } = await $.command.run(comando('recargar'))
  expect(text).toContain('2 mascotas listas')
  expect(text).toContain('rota.json: «especie» es obligatoria')
})

test('con el chat muy angosto no se dibuja, y /mascota lo avisa', async ($, on) => {
  mundo(on)
  await $.session.start(INICIO)
  const props = { ...AL_LADO.props, maxColumns: 2, floatColumns: 50 }
  const ui = await $.ui.mount({ ...AL_LADO, props, surface: 'desktop' })
  expect(await ui.find({ type: 'Client' })).toBe(undefined)
  expect((await $.command.run(comando(''))).text).toContain('ensancha')
  await ui.unmount()
})

for (const surface of ['mobile', 'vscode'] as const) {
  test(`va en la franja con un botón (${surface})`, async ($, on) => {
    const reloj = mundo(on)
    await $.session.start(INICIO)
    const ui = await $.ui.mount({
      plugin: 'mascota-ascii',
      component: 'AbovePrompt',
      surface,
      props: {
        hasSurvey: false,
        isCollapsed: false,
        isWorking: false,
        maxRows: 20,
        bodyColumns: 60,
        scroll: { offset: 0, bodyRows: 20 },
        view: {},
      },
    })
    expect(await ui.find({ type: 'Text', text: '%o o%' })).toBeDefined()
    for (let i = 0; i < 3; i += 1) await ui.press({ key: 'mimo' })
    await reloj.advance(1_200)
    expect(await ui.find({ type: 'Text', text: 'arghos clic' })).toBeDefined()
    await ui.unmount()
  })
}

test('núcleo: reglas puras', () => {
  expect(revisar('schnauzer', ARGHOS)).toEqual([])
  expect(revisar('Mi Perro', ARGHOS)).toHaveLength(1)
  expect(revisar('x', { ...ARGHOS, cuadros: [['ab'], ['abc']] })[0]).toContain('mide 3')
  expect(revisar('x', { ...ARGHOS, cuadros: [['ñ'], ['a']] })[0]).toContain('ASCII')
  expect([21, 22, 0, 5, 6].map(esNoche)).toEqual([false, true, true, true, false])
  expect(momentoReal('fin', 23, 0.4)).toBe('noche')
  expect(momentoReal('error', 23, 0)).toBe('error')
  expect(elegirFrase([{ fin: ['a', 'b'] }], 'fin', 'a', 0)).toBe('b')
  expect(elegirFrase([{ cualquiera: ['z'] }], 'fin', 'z', 0)).toBe('z')
  expect(limpiar(' hola\n\u001b[31m  tú ', 20)).toBe('hola [31m tú')
  const perro = ['^ ^', 'o o', ' w ', 'U U']
  const piso = AIRE + 1 // donde empieza el dibujo
  const linea = (y: number, x = 0) => ({ x, y: piso + y, columns: 3, rows: 1 })
  expect(cuantoSeAgacha(perro, [])).toBe(0)
  expect(cuantoSeAgacha(perro, [linea(-1)])).toBe(0) // solo toca el aire
  expect(cuantoSeAgacha(perro, [linea(0)])).toBe(1)
  expect(cuantoSeAgacha(perro, [linea(1)])).toBe(2)
  expect(cuantoSeAgacha(perro, [linea(2)])).toBe(4) // no alcanza ni para asomarse
  expect(cuantoSeAgacha(perro, [linea(0, 3)])).toBe(0) // al costado, no encima
  expect(cuantoSeAgacha(perro, [{ x: 0, y: piso + 2, columns: 1, rows: 1 }])).toBe(0) // hueco del dibujo
  // Una barrita delgada cuenta a cualquier altura, y también entre los ojos.
  for (const y of [piso + 0.1, piso + 0.35, piso + 0.6, piso + 0.7]) {
    expect(cuantoSeAgacha(perro, [{ x: 0, y, columns: 3, rows: 0.28 }])).toBe(1)
  }
  expect(cuantoSeAgacha(perro, [{ x: 1, y: piso + 0.4, columns: 1, rows: 0.28 }])).toBe(1)
  // El roce de algo de afuera, pegado al borde, no.
  expect(cuantoSeAgacha(perro, [{ x: 0, y: piso + 3.8, columns: 3, rows: 0.2 }])).toBe(0)
  expect(partir('hola qué tal', 8)).toEqual(['hola qué', 'tal'])
  expect(partir('abcdefg hi', 3)).toEqual(['abc', 'def', 'g', 'hi'])
  expect(sitios(0, 0, 11)).toEqual([])
  expect(sitios(9, 0, 11)).toEqual([0, 4, 8])
  expect([0, 1, 2, 3, 4].map(n => sitios(1, n, 11))).toEqual([[4], [6], [8], [2], [0]])
  expect(tramos('%%a', '%')).toEqual([
    { texto: '%%', tenue: true },
    { texto: 'a', tenue: false },
  ])
})
