// El globo. Aparece solo donde no hay nada debajo: nunca se encima al texto.
import type { ClientModule } from 'claude-code'

import { estorbos } from './nucleo'

type Props = {
  lineas: string[]
  /** Columna de la punta, contada desde la izquierda; null si va al costado. */
  punta: number | null
}
type Estado = { visible: boolean }

const TIC_MS = 100
/** El sitio debe seguir libre este rato antes de mostrarse: el texto se mueve mucho. */
const TICS_LIBRE = 3

const Globo: ClientModule<Props, Estado> = ({ lineas, punta }, surface) => {
  const { Box, Text } = surface.elements
  const estado = surface.state ?? { visible: false }
  // Las zonas ya vienen recortadas al globo: si hay una, es que taparía algo.
  const estorba = () => estorbos(surface.beneath, surface.columns, surface.rows).length > 0

  if (surface.state === undefined) {
    surface.setState(estado)
    let libre = 0
    surface.every(TIC_MS, () => {
      libre = estorba() ? 0 : libre + 1
      const visible = libre >= TICS_LIBRE
      if (visible !== surface.state?.visible) surface.setState({ visible })
    })
  }
  if (!estado.visible || estorba()) return <Box />

  return (
    <Box flexDirection="column">
      <Box borderStyle="round" paddingX={1} flexDirection="column">
        {lineas.map(linea => (
          <Text>{linea}</Text>
        ))}
      </Box>
      {punta !== null && <Text>{' '.repeat(punta) + 'v'}</Text>}
    </Box>
  )
}

export default Globo
