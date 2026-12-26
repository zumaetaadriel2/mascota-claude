// El dibujo animado. Corre en la pantalla, no en el modelo: parpadear no gasta nada.
import type { ClientModule } from 'claude-code'

import { centrar, tramos } from './nucleo'

type Props = {
  cuadros: string[][]
  color?: string
  tenues: string
  habla: boolean
  mimos: number
}
type Estado = { cuadro: number; fiesta: number; mimosVistos: number }

const TIC_MS = 250
const TICS_ENTRE_PARPADEOS = 16
const TICS_DE_FIESTA = 8

const Mascota: ClientModule<Props, Estado> = (props, surface) => {
  const { Box, Text } = surface.elements
  const estado = surface.state ?? { cuadro: 0, fiesta: 0, mimosVistos: props.mimos }

  if (surface.state === undefined) {
    surface.setState(estado)
    let tic = 0

    surface.every(TIC_MS, () => {
      const antes = surface.state
      if (antes === undefined) return

      tic = (tic + 1) % TICS_ENTRE_PARPADEOS
      const fiesta = Math.max(0, antes.fiesta - 1)
      const quieta = surface.isMotionReduced || !surface.isWindowFocused
      const cuadro = fiesta > 0 ? 2 : tic === 0 && !quieta ? 1 : 0

      if (cuadro !== antes.cuadro || fiesta !== antes.fiesta) {
        surface.setState({ ...antes, cuadro, fiesta })
      }
    })
    surface.onPointer(evento => {
      if (evento.type === 'down' && evento.button === 'left') {
        surface.post({ tipo: 'mimo' })
      }
    })
  } else if (estado.mimosVistos !== props.mimos) {
    surface.setState({ cuadro: 2, fiesta: TICS_DE_FIESTA, mimosVistos: props.mimos })
  }

  // Con dos cuadros no hay gesto propio: se queda en el normal.
  const filas = props.cuadros[estado.cuadro] ?? props.cuadros[0] ?? []
  const ancho = filas[0]?.length ?? 0
  const arriba = estado.fiesta > 0 ? '<3 <3' : props.habla ? 'v' : ''

  return (
    <Box flexDirection="column">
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
