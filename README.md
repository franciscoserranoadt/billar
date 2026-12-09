# Piru Billar

Billar (pool) 3D realista para Android, con gráficos a la resolución nativa del móvil.

- **Física real**: deslizamiento y rodadura sobre el paño, efecto alto/bajo/lateral, "squirt" del taco,
  fricción entre bolas (throw), bandas con rebote según la velocidad y troneras con picos (jaws) reales.
  Mesa de 9 pies reglamentaria.
- **5 locales**: Bar Paco (bar de barrio), The Clover (pub irlandés), Neón Club (discoteca con luces,
  láseres y bola de espejos), Salón Imperial (club clásico) y Chiringuito (playa al atardecer).
- **Modos**: Bola 8, Bola 9 y Práctica libre. Contra la CPU (fácil, normal, pro) o 2 jugadores en el mismo móvil.
- **Gráficos**: three.js con iluminación HDR, bloom, tono ACES, sombras suaves y reflejos en las bolas.
- **Sonido**: choques, bandas y troneras sintetizados, y ambiente/música propios de cada local.

## Código
El juego está en `src/` (un archivo por parte). `python3 src/build.py` genera `app/src/main/assets/game.js`.

## Actualización automática
La app descarga sola `index.html` y `game.js` de este repositorio cuando sube `version.txt`,
así que los cambios llegan sin instalar otra APK. Cada cambio en `main` compila la APK firmada
en **Releases → "Piru Billar (última versión)"**.
