// Revisa mascotas sin abrir Claude Code. Necesita Node 22.18 o superior.
//   node scripts/validar.mjs                  todas las de mascotas/
//   node scripts/validar.mjs ruta/mia.json    solo esa
import { readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { revisar } from '../hooks/nucleo.ts'

const carpeta = join(dirname(fileURLToPath(import.meta.url)), '..', 'mascotas')
const pedidas = process.argv.slice(2)
const archivos = pedidas.length
  ? pedidas
  : readdirSync(carpeta).filter(a => a.endsWith('.json')).map(a => join(carpeta, a))

let fallas = 0
for (const archivo of archivos) {
  const id = basename(archivo, '.json')
  let malas
  let dato
  try {
    dato = JSON.parse(readFileSync(archivo, 'utf8'))
    malas = revisar(id, dato)
  } catch (error) {
    malas = [`no se pudo leer: ${error.message}`]
  }
  if (malas.length === 0) {
    console.log(`bien  ${id} (${dato.nombre})`)
    if (pedidas.length) {
      dato.cuadros[0].forEach((_, f) => console.log('  ' + dato.cuadros.map(c => c[f]).join('    ')))
    }
  } else {
    fallas += 1
    console.log(`MAL   ${id}`)
    malas.forEach(m => console.log(`      - ${m}`))
  }
}
console.log(`\n${archivos.length - fallas} de ${archivos.length} mascotas correctas`)
process.exitCode = fallas ? 1 : 0
