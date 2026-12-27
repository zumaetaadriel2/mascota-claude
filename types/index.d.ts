/** Lo que se dibuja ahora mismo. */
export type Vista = {
  id: string
  nombre: string
  cuadros: string[][]
  color?: string
  tenues: string
  oculta: boolean
  frase: string | null
  /** Sube con cada mimo; el dibujo lo usa para mostrar corazones. */
  mimos: number
  /** Se agachó porque taparía algo: no muestra el globo. */
  agachada: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'mascota-ascii': { vista: Shaped<Vista | null> }
  }
}
