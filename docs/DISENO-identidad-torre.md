# Identidad visual: la torre de Babel (2026-12-05)

## Por qué
La identidad anterior (fondo crema, acento terracota, etiquetas en mayúsculas con letra
monoespaciada, flechas "→" en los botones, tarjetas iguales) es el aspecto que hoy se lee
como "hecho por IA". Babelito necesitaba algo propio.

## Concepto
Babelito viene de Babel. Cada cosa que aprendés es un ladrillo de tu torre. La torre es el
elemento memorable: aparece en la marca, en el día de Inicio y en el login.

## Tokens (index.css)
Los nombres son históricos; el valor cambió:

| Token | Rol | Día | Noche |
|---|---|---|---|
| `ink-900` | fondo | `#F3F4FA` hielo | `#0F1230` índigo |
| `paper` | texto | `#171A3A` tinta índigo | `#EEF0FF` |
| `coral` | primario | `#3047E5` cobalto | `#7D8CFF` |
| `gold` / `gold-soft` | XP y racha (texto / relleno) | `#9A6200` / `#FFC23D` | `#FFD166` / `#FFDE8C` |
| `mint` | hecho, correcto | `#0A8562` | `#3DDBA8` |
| `sky` | puerta Aprender | `#7C46F0` violeta | `#B79CFF` |
| `rose` | errores, cariño | `#DE3462` | `#FF7A98` |

`--brick`: sombra sólida desplazada (no un halo) para bloques protagonistas y ladrillos.

## Tipografía
- **Unbounded** (600 y 800): títulos y cifras. Ancha y geométrica, como un ladrillo.
  En títulos chicos va en 600 (`.font-display.font-bold`).
- **Figtree** (400–700): todo el texto. No hay letra monoespaciada: `font-mono` usa Figtree.

## Reglas
- Sin etiquetas en mayúsculas ni espaciadas; `.eyebrow` es una frase corta en cobalto.
- Sin "→" en el texto de los botones (un ícono sí, si ayuda).
- Un solo acento de color por bloque; no se colorea media frase de un título.
- El movimiento acompaña una acción (poner un ladrillo, tildar, festejar) o un único
  momento de carga (la torre de frases del login, la marca que se arma).

## Piezas
- `BrandMark.tsx`: la marca (tres ladrillos escalonados). Igual que `public/favicon.svg`.
- `TodayCard.tsx`: el día como torre: Hablar abajo, Frase, Palabra arriba. El ladrillo cae
  al completarse (`.brick-set`); el actual late (`.brick-current`).
- `WordTower.tsx`: torre de frases del login.

## Pantallas internas
- Repaso: el progreso es una fila de ladrillos (uno por tarjeta; con más de 24, una barra).
- Lectura e Historias: tarjetas como libros, con un lomo de color por nivel (A = hoja,
  B = cobalto, C = violeta; historia leída = lomo verde).
- Chat: burbujas con forma de globo (esquina recta del lado de quien habla) que entran
  desde ese lado.
- Íconos de la app instalada (`icon-192.png`, `icon-512.png`): la torre sobre cobalto,
  dentro de la zona segura de los íconos "maskable".
