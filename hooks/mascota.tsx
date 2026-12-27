// El dibujo animado. Corre en la pantalla, no en el modelo: moverse no gasta nada.
import type { ClientModule } from 'claude-code'

import { AIRE, centrar, cuantoSeAgacha, tramos } from './nucleo'

type Props = {
  cuadros: string[][]
  color?: string
  tenues: string
  habla: boolean
  mimos: number
  /** Al costado del mensaje o parada encima. */
  lugar: 'lado' | 'encima'
  /** Columnas del chat: si cambian de golpe, salta. */
  columnas: number
}
type Estado = {
  cuadro: number
  fiesta: number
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
        salto !== antes.salto ||
        baja !== antes.baja
      ) {
        surface.setState({ ...antes, cuadro, fiesta, salto, baja })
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
        ...(mimada && { cuadro: 2, fiesta: TICS_DE_FIESTA, mimos: props.mimos }),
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
  const arriba = estado.fiesta > 0 ? '<3 <3' : props.habla ? 'v' : ''
  const altura = estado.salto === null ? 0 : (SALTO[estado.salto] ?? 0)
  if (filas.length === 0) return <Box />

  return (
    <Box flexDirection="column" paddingTop={AIRE - altura + estado.baja}>
      <Text color={estado.fiesta > 0 ? '#d9536f' : undefined}>{centrar(arriba, ancho)}</Text>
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
