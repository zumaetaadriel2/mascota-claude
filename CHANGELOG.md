# Changelog

Formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y
[versionado semántico](https://semver.org/lang/es/).

## [Unreleased]

### Added

- Salta al aparecer y cuando cambia el ancho del chat, por ejemplo al abrir la terminal.
- Se agacha, o se esconde del todo, si taparía el texto o la interfaz, y vuelve cuando hay sitio.
- Un gesto de vez en cuando, además del parpadeo.

### Changed

- Salen dos corazones por cada toque y suben flotando, pero la mascota habla solo cuando paras, tras 3 o más toques seguidos.
- Tocar la mascota cierra el globo que tenga abierto.
- Los mimos seguidos se guardan juntos, en una sola escritura.

### Fixed

- La mascota ya no desaparece cuando el chat es angosto: se para encima del mensaje.
- El globo ya no sale encima del texto: aparece solo si su sitio está libre.
- La mascota también esquiva cosas delgadas, como las barras de color de la lista de cambios.
- Los corazones ya no salen encima del texto.

## [0.1.0] - 2026-12-26

### Added

- 11 mascotas ASCII con parpadeo y gesto, cada una en su archivo JSON. Arghos, el schnauzer, viene por defecto.
- Globo con frases en español al empezar, al trabajar, al terminar, con errores y de noche.
- Reacción al clic con corazones, frase y contador de mimos.
- Comando `/mascota` para elegir, nombrar, enseñar frases, silenciar y ocultar.
- Carpeta personal `~/.claude/mascotas` para mascotas propias.
- Skill `crear-mascota`, guía manual, galería y revisor de mascotas.

[Unreleased]: https://github.com/zumaetaadriel2/mascota-claude/compare/v0.1.0...develop
[0.1.0]: https://github.com/zumaetaadriel2/mascota-claude/releases/tag/v0.1.0
