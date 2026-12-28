// Lógica pura: sin `$`, sin dibujo. La usan el mod, las pruebas y scripts/validar.mjs.

export const MOMENTOS = ['inicio', 'trabajando', 'fin', 'error', 'noche', 'clic'] as const
export type Momento = (typeof MOMENTOS)[number]

/** Lo que se puede escribir en «frases»: los momentos y el comodín. */
export const GRUPOS = [...MOMENTOS, 'cualquiera'] as const
export type Grupo = (typeof GRUPOS)[number]
export type Frases = Partial<Record<Grupo, string[]>>

export type Mascota = {
  id: string
  nombre: string
  especie: string
  autor?: string
  color?: string
  tenues?: string
  /** Normal, parpadeo y, si hay tercero, gesto al recibir un clic. */
  cuadros: string[][]
  frases: Frases
}

export const LIMITES = {
  ancho: 22,
  alto: 10,
  frase: 90,
  nombre: 20,
} as const

export const ID_VALIDO = /^[a-z0-9]+(-[a-z0-9]+)*$/

const esTexto = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Todos los problemas de una mascota, en español; lista vacía si está bien. */
export function revisar(id: string, dato: unknown): string[] {
  const malas: string[] = []

  if (!ID_VALIDO.test(id)) {
    malas.push('el nombre del archivo solo lleva minúsculas sin tilde, números y guiones')
  }
  if (!esObjeto(dato)) {
    return [...malas, 'el archivo debe contener un objeto JSON { … }']
  }
  if (!esTexto(dato.nombre) || dato.nombre.length > LIMITES.nombre) {
    malas.push(`«nombre» es obligatorio y tiene como máximo ${LIMITES.nombre} caracteres`)
  }
  if (!esTexto(dato.especie)) {
    malas.push('«especie» es obligatoria')
  }
  if (dato.color !== undefined && !(esTexto(dato.color) && /^#[0-9a-f]{6}$/i.test(dato.color))) {
    malas.push('«color» debe ser hexadecimal, como "#b5702c"')
  }
  if (dato.tenues !== undefined && typeof dato.tenues !== 'string') {
    malas.push('«tenues» debe ser un texto con los caracteres que van más claros')
  }

  revisarCuadros(dato.cuadros, malas)
  revisarFrases(dato.frases, malas)

  return malas
}

function revisarCuadros(cuadros: unknown, malas: string[]) {
  if (!Array.isArray(cuadros) || cuadros.length < 2 || cuadros.length > 3) {
    malas.push('«cuadros» debe tener 2 o 3 dibujos')
    return
  }

  const primero: unknown = cuadros[0]
  const alto = Array.isArray(primero) ? primero.length : 0
  const ancho = Array.isArray(primero) ? String(primero[0] ?? '').length : 0

  if (alto < 1 || alto > LIMITES.alto || ancho < 1 || ancho > LIMITES.ancho) {
    malas.push(`el dibujo debe medir como máximo ${LIMITES.ancho} columnas por ${LIMITES.alto} filas`)
  }

  cuadros.forEach((cuadro: unknown, c) => {
    if (!Array.isArray(cuadro) || cuadro.length !== alto) {
      malas.push(`el cuadro ${c + 1} debe tener ${alto} filas, como el primero`)
      return
    }
    cuadro.forEach((fila: unknown, f) => {
      const donde = `cuadro ${c + 1}, fila ${f + 1}`
      if (typeof fila !== 'string') {
        malas.push(`${donde}: debe ser un texto`)
      } else if (!/^[\x20-\x7e]*$/.test(fila)) {
        malas.push(`${donde}: usa solo caracteres ASCII, sin tildes ni emojis`)
      } else if (fila.length !== ancho) {
        malas.push(`${donde}: mide ${fila.length} y debe medir ${ancho}; completa con espacios`)
      }
    })
  })
}

function revisarFrases(frases: unknown, malas: string[]) {
  if (!esObjeto(frases)) {
    malas.push('«frases» es obligatorio')
    return
  }
  for (const grupo of Object.keys(frases)) {
    if (!(GRUPOS as readonly string[]).includes(grupo)) {
      malas.push(`«frases.${grupo}» no existe; usa ${GRUPOS.join(', ')}`)
    }
  }
  for (const grupo of GRUPOS) {
    const lista = frases[grupo]
    if (lista === undefined && grupo === 'cualquiera') continue
    if (!Array.isArray(lista) || lista.length === 0) {
      malas.push(`«frases.${grupo}» necesita al menos una frase`)
      continue
    }
    lista.forEach((frase: unknown, i) => {
      if (!esTexto(frase) || frase.length > LIMITES.frase) {
        malas.push(`«frases.${grupo}» n.º ${i + 1}: entre 1 y ${LIMITES.frase} caracteres`)
      }
    })
  }
}

/** De 10 p. m. a 6 a. m. */
export const esNoche = (hora: number) => hora >= 22 || hora < 6

/** De noche, el saludo siempre es nocturno y el cierre lo es la mitad de las veces. */
export function momentoReal(momento: Momento, hora: number, azar: number): Momento {
  if (!esNoche(hora)) return momento
  if (momento === 'inicio') return 'noche'
  return momento === 'fin' && azar < 0.5 ? 'noche' : momento
}

/** Una frase del momento, distinta de la anterior si hay de dónde elegir. */
export function elegirFrase(
  fuentes: readonly Frases[],
  momento: Momento,
  anterior: string | null,
  azar: number,
): string | null {
  const todas = fuentes.flatMap(f => [...(f[momento] ?? []), ...(f.cualquiera ?? [])])
  const otras = todas.filter(f => f !== anterior)
  const lista = otras.length > 0 ? otras : todas
  return lista[Math.floor(azar * lista.length)] ?? null
}

/** Texto de una persona: una línea, sin caracteres de control, con tope. */
export const limpiar = (texto: string, tope: number) =>
  texto
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, tope)
    .trim()

/** Para comparar sin tildes ni mayúsculas. */
export const llano = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

/** Filas libres sobre la primera de corazones: el sitio para que suban y para saltar. */
export const AIRE = 4
/** Asomar menos filas que esto no se entiende: mejor se esconde entera. */
const MINIMO_ASOMADA = 2
/** Un roce menor que esto, en celdas, no cuenta como tapar. */
const ROCE = 0.3

type Zona = { x: number; y: number; columns: number; rows: number }

/**
 * Lo que de verdad estorba en una región. Las zonas llegan recortadas a ella: una
 * tirita pegada al borde es el roce de algo de afuera, pero una suelta adentro es
 * algo delgado de verdad, como las barras de color de una lista de cambios.
 */
export const estorbos = (zonas: readonly Zona[], columnas: number, filas: number) =>
  zonas.filter(z => {
    const alBorde = (desde: number, largo: number, total: number) =>
      largo <= ROCE && (desde <= 0 || desde + largo >= total)
    return !alBorde(z.x, z.columns, columnas) && !alBorde(z.y, z.rows, filas)
  })

/** Si algo pisa la fila `y` entre dos columnas. Lo delgado cuenta aunque pise poco. */
export const pisada = (zonas: readonly Zona[], y: number, desde: number, hasta: number) =>
  zonas.some(
    z =>
      Math.min(hasta, z.x + z.columns) - Math.max(desde, z.x) > Math.min(ROCE, z.columns * 0.4) &&
      Math.min(y + 1, z.y + z.rows) - Math.max(y, z.y) > Math.min(ROCE, z.rows * 0.4),
  )

/**
 * Cuántas filas debe bajar el dibujo para no encimarse con nada: 0 si está libre,
 * todas si no hay sitio. Al bajar asoma solo la parte de arriba.
 */
export function cuantoSeAgacha(filas: readonly string[], ocupado: readonly Zona[]): number {
  // El dibujo empieza debajo del aire y de la fila de corazones.
  const piso = AIRE + 1
  const zonas = estorbos(ocupado, filas[0]?.length ?? 0, piso + filas.length)

  for (let baja = 0; baja === 0 || filas.length - baja >= MINIMO_ASOMADA; baja += 1) {
    const libre = filas
      .slice(0, filas.length - baja)
      // Cuenta la silueta entera: entre los ojos tampoco debe verse nada.
      .every(
        (fila, i) =>
          fila.trim() === '' ||
          !pisada(zonas, piso + baja + i, fila.search(/\S/), fila.trimEnd().length),
      )
    if (libre) return baja
  }
  return filas.length
}

/**
 * En qué columnas salen los corazones de una fila. `salidos` son los que ya hubo:
 * cambia el sitio de cada uno para que no suban en columna. Devuelve menos de los
 * pedidos si no entran; el resto espera a la fila siguiente.
 */
export function sitios(pedidos: number, salidos: number, ancho: number): number[] {
  const todos: number[] = []
  for (let x = (salidos % 2) * 2; x + 2 <= ancho; x += 4) todos.push(x)
  return Array.from(
    { length: Math.min(pedidos, todos.length) },
    (_, i) => todos[(Math.floor(salidos / 2) + 1 + i) % todos.length]!,
  ).sort((a, b) => a - b)
}

/** Parte un texto en líneas de hasta `ancho` letras, sin cortar palabras si se puede. */
export function partir(texto: string, ancho: number): string[] {
  const lineas: string[] = []
  let linea = ''
  for (let palabra of texto.split(' ')) {
    if (linea !== '' && linea.length + 1 + palabra.length <= ancho) {
      linea += ` ${palabra}`
      continue
    }
    if (linea !== '') lineas.push(linea)
    while (palabra.length > ancho) {
      lineas.push(palabra.slice(0, ancho))
      palabra = palabra.slice(ancho)
    }
    linea = palabra
  }
  return linea === '' ? lineas : [...lineas, linea]
}

/** Parte una fila en tramos normales y tenues. */
export function tramos(fila: string, tenues: string): { texto: string; tenue: boolean }[] {
  const partes: { texto: string; tenue: boolean }[] = []
  for (const letra of fila) {
    const tenue = tenues.includes(letra)
    const ultima = partes.at(-1)
    if (ultima && ultima.tenue === tenue) ultima.texto += letra
    else partes.push({ texto: letra, tenue })
  }
  return partes
}
