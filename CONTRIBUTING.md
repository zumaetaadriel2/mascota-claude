# Cómo contribuir

La forma más fácil de ayudar es **traer una mascota nueva**.

## Agregar una mascota

1. Créala con la [guía](docs/crear-mascota.md) o con `/mascota-ascii:crear-mascota`.
2. Haz un fork y copia tu archivo en `mascotas/`. Pon tu usuario de GitHub en `autor`.
3. Revísala y actualiza la galería:
   ```
   node scripts/validar.mjs
   node scripts/galeria.mjs
   ```
4. Abre un pull request con el título `feat: agregar mascota <nombre>`.

Requisitos:

- Dibujo y frases originales, sin personajes de películas, juegos o marcas.
- Mínimo 3 frases por momento, en español.
- Humor amable: nada ofensivo, político ni discriminatorio.

## Cambiar el código

Corre `claude plugin validate .` y `claude plugin test .` antes del pull request, y cuenta cómo lo probaste.
Usa [Conventional Commits](https://www.conventionalcommits.org/es/).

Al contribuir aceptas que tu aporte se publique con la licencia [MIT](LICENSE).
