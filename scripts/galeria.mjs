// Vuelve a escribir docs/galeria.md a partir de mascotas/. Uso: node scripts/galeria.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const fichas = readdirSync(join(raiz, 'mascotas'))
  .filter(a => a.endsWith('.json'))
  .sort((a, b) => Number(b === 'schnauzer.json') - Number(a === 'schnauzer.json') || a.localeCompare(b))
  .map(archivo => {
    const m = JSON.parse(readFileSync(join(raiz, 'mascotas', archivo), 'utf8'))
    const dibujo = m.cuadros[0].map((_, f) => m.cuadros.map(c => c[f]).join('      ').trimEnd())
    const autor = m.autor ? ` · por [@${m.autor}](https://github.com/${m.autor})` : ''
    return [
      `## ${m.nombre}`,
      '',
      `${m.especie}${autor} · \`/mascota elegir ${archivo.slice(0, -5)}\``,
      '',
      '```text',
      ...dibujo,
      '```',
      '',
      `> ${m.frases.clic[0]}`,
      '',
    ].join('\n')
  })

writeFileSync(
  join(raiz, 'docs', 'galeria.md'),
  `# Galería\n\nCada mascota en sus cuadros: normal, parpadeo y gesto al hacerle clic.\n\n${fichas.join('\n')}`,
)
console.log(`${fichas.length} mascotas en docs/galeria.md`)
