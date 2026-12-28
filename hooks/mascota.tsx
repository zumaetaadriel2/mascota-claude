// El dibujo animado. Corre en la pantalla, no en el modelo: moverse no gasta nada.
import type { ClientModule } from 'claude-code'

import { AIRE, cuantoSeAgacha, estorbos, pisada, sitios, tramos } from './nucleo'

type Props = {
  cuadros: string[][]
  color?: string
  tenues: string
  mimos: number
  /** Con el globo encima de la cabeza, los corazones no se dibujan: se cruzarían. */
  globoEncima: boolean
  /** Al costado del mensaje o parada encima. */
  lugar: 'lado' | 'encima'
  /** Columnas del chat: si cambian de golpe, salta. */
  columnas: number
}
type Estado = {
  cuadro: number
  fiesta: number
  /** Corazones que van subiendo: las columnas de cada fila, de arriba abajo. */
  lluvia: number[][]
  /** Corazones que aún no salen. */
  pendientes: number
  salidos: number
  /** Paso del salto en curso; null si está en el piso. */
  salto: number | null
  /** Filas que se agachó para no tapar nada. */
  baja: number
  // Lo último que se vio de las props, para notar los cambios.
  mimos: number
  lugar: Props['lugar']
  columnas: number
  filas: string[]
}

const TIC_MS = 100
const CICLO = 120 // 12 s: tres parpadeos y un gesto
const TICS_DE_FIESTA = 20
const TICS_POR_FILA = 2
const SIN_LLUVIA: number[][] = Array.from({ length: AIRE + 1 }, () => [])
const CORAZONES_POR_TOQUE = 2
const ROSADO = '#d9536f'
/** Altura de cada paso, en filas: un brinco y un rebote. */
const SALTO = [1, 2, 2, 1, 0, 1, 0]
/** Un cambio de ancho menor que esto no la asusta. */
const COLUMNAS_PARA_SALTAR = 4
/** Espera a que el sitio siga libre antes de levantarse: el texto se mueve mucho. */
const TICS_LIBRE = 8

const Mascota: ClientModule<Props, Estado> = (props, surface) => {
  const { Box, Text } = surface.elements
  const normal = props.cuadros[0] ?? []
  const estado: Estado = surface.state ?? {
    cuadro: 0,
    fiesta: 0,
    lluvia: SIN_LLUVIA,
    pendientes: 0,
    salidos: 0,
    salto: 0,
    baja: 0,
    mimos: props.mimos,
    lugar: props.lugar,
    columnas: props.columnas,
    filas: normal,
  }

  if (surface.state === undefined) {
    surface.setState(estado)
    let tic = 0
    let libre = 0

    surface.every(TIC_MS, () => {
      const antes = surface.state
      if (antes === undefined) return
      tic = (tic + 1) % CICLO

      const fiesta = Math.max(0, antes.fiesta - 1)
      // Los corazones que no entran en una fila salen en la siguiente.
      let { lluvia, pendientes, salidos } = antes
      const hayLluvia = lluvia.some(fila => fila.length > 0)
      if (surface.isMotionReduced) {
        // Quietos sobre la cabeza hasta que termina la fiesta.
        if (pendientes > 0) {
          const fila = sitios((lluvia.at(-1)?.length ?? 0) + pendientes, 0, antes.filas[0]?.length ?? 0)
          lluvia = [...SIN_LLUVIA.slice(1), fila]
          pendientes = 0
        } else if (fiesta === 0 && hayLluvia) lluvia = SIN_LLUVIA
      } else if (tic % TICS_POR_FILA === 0 && (pendientes > 0 || hayLluvia)) {
        const fila = sitios(pendientes, salidos, antes.filas[0]?.length ?? 0)
        lluvia = [...lluvia.slice(1), fila]
        pendientes -= fila.length
        salidos += fila.length
      }
      const siguiente = antes.salto === null ? null : antes.salto + 1
      const salto =
        siguiente === null || siguiente >= SALTO.length || surface.isMotionReduced
          ? null
          : siguiente

      const meta = cuantoSeAgacha(antes.filas, surface.beneath)
      libre = meta < antes.baja ? libre + 1 : 0
      let baja = antes.baja
      if (surface.isMotionReduced) baja = meta
      else if (meta > baja) baja = Math.min(meta, baja + 2)
      else if (libre >= TICS_LIBRE) baja -= 1

      const quieta = surface.isMotionReduced || !surface.isWindowFocused
      const cuadro =
        fiesta > 0 || (!quieta && tic >= 100 && tic < 106) ? 2 : !quieta && tic % 40 < 2 ? 1 : 0

      if (
        cuadro !== antes.cuadro ||
        fiesta !== antes.fiesta ||
        lluvia !== antes.lluvia ||
        salto !== antes.salto ||
        baja !== antes.baja
      ) {
        surface.setState({
          ...antes,
          cuadro,
          fiesta,
          lluvia,
          pendientes,
          salidos,
          salto,
          baja,
        })
      }
      if (baja > 0 !== antes.baja > 0) surface.post({ mimo: false, agachada: baja > 0 })
    })
    surface.onPointer(evento => {
      if (evento.type === 'down' && evento.button === 'left') {
        surface.post({ mimo: true, agachada: (surface.state?.baja ?? 0) > 0 })
      }
    })
  } else {
    const mimada = estado.mimos !== props.mimos
    const movida =
      estado.lugar !== props.lugar ||
      Math.abs(estado.columnas - props.columnas) >= COLUMNAS_PARA_SALTAR
    const otra = estado.filas.join('\n') !== normal.join('\n')

    if (mimada || movida || otra) {
      surface.setState({
        ...estado,
        ...(mimada && {
          cuadro: 2,
          fiesta: TICS_DE_FIESTA,
          mimos: props.mimos,
          pendientes: 
            estado.pendientes + CORAZONES_POR_TOQUE * Math.max(0, props.mimos - estado.mimos),
        }),
        ...(movida && {
          salto: surface.isMotionReduced ? null : (estado.salto ?? 0),
          lugar: props.lugar,
          columnas: props.columnas,
        }),
        ...(otra && { filas: normal, baja: 0 }),
      })
    }
  }

  // Con dos cuadros no hay gesto propio: se queda en el normal.
  const dibujo = props.cuadros[estado.cuadro] ?? normal
  const filas = dibujo.slice(0, Math.max(0, dibujo.length - estado.baja))
  const ancho = normal[0]?.length ?? 0
  const altura = estado.salto === null ? 0 : (SALTO[estado.salto] ?? 0)
  if (filas.length === 0) return <Box />

  // Cada corazón que se encimaría a algo se omite; sin ninguno, queda la cara feliz.
  const zonas = estorbos(surface.beneath, ancho, AIRE + 1 + normal.length)
  const subiendo = estado.lluvia.slice(altura).map((columnas, i) =>
    columnas
      .filter(x => !props.globoEncima && !pisada(zonas, estado.baja + i, x, x + 2))
      .reduce((fila, x) => `${fila.padEnd(x)}<3`, '')
      .padEnd(ancho),
  )

  return (
    <Box flexDirection="column" paddingTop={estado.baja}>
      {subiendo.map(fila => (
        <Text color={ROSADO}>{fila}</Text>
      ))}
      {filas.map(fila => (
        <Text color={props.color} wrap="clip">
          {tramos(fila, props.tenues).map(t => (
            <Text dimColor={t.tenue}>{t.texto}</Text>
          ))}
        </Text>
      ))}
    </Box>
  )
}

export default Mascota
