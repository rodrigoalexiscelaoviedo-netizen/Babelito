# Sesión de voz diaria (`/today`)

## Problema

El paso "frase / se marca" del Home era lindo pero no se entendía: la persona tenía que
autodeclarar "lo dije 3 veces" y tildar a mano. La conversación del día era un chat escrito,
que cuesta completar. Resultado: el día quedaba sin hacer.

## Decisión

El día tiene **dos pasos** y ninguno se marca a mano:

1. **Sesión de voz (5 min, `/today`)**: ejercicios cortos, a pantalla completa, que se
   corrigen solos. Al terminar marca `chunk_done` y `word_done`.
2. **Llamada al coach (2 min, `/live`)**: conversación por voz con el tema del día
   (`state.topic`). La llamada ≥ 60 s ya marcaba `convo_done` por XP de conversación.
   El chat escrito queda como alternativa ("Prefer typing?").

## Ejercicios (en este orden)

| Ejercicio | Método | Teclado |
|---|---|---|
| Escuchar y elegir el significado | comprensión auditiva | no |
| Armar la frase con fichas | orden de palabras / chunk | no |
| Repetir en voz alta | shadowing (Azure si está, si no comparación de texto) | no |
| Par mínimo (solo inglés) | discriminación de sonidos | no |
| Responder al coach usando la frase | output oral guiado, corregido por IA | opcional |
| Habla conectada (solo inglés) | linking / reducciones | no |
| Responder usando la palabra del día | output oral | opcional |

La lógica pura vive en `src/lib/voiceSession.ts` (con tests). Cada ejercicio es un
componente en `src/components/drills/` que reporta una sola vez `(correcto, feedback)`;
`DailySession` muestra el panel de abajo y avanza.

## Reglas de diseño

- Nunca trabarse: dos intentos fallidos al repetir ofrecen "seguir igual"; sin micrófono
  hay alternativa ("I said it" / escribir).
- Feedback inmediato en un panel inferior (bien = mint, casi = gold, mal = rose) con botón
  para escuchar la versión correcta.
- Progreso como ladrillos (identidad de la torre). Sin "→" ni mayúsculas en botones.
- Elogios rotan con un contador de módulo (`praise()`), no con `Math.random` en render.
- Animaciones con `backwards` y desactivadas con `prefers-reduced-motion`.

## Método YouTalk

Investigado: video-curso + masterclass en vivo + club de conversación + profesor IA. Lo
"único" es marketing; lo útil (hablar desde el día 1, shadowing, conversación con IA) ya
está acá. Lo que sumamos con respaldo: shadowing verificado, pares mínimos, habla
conectada, output oral guiado; gramática por voz (fase 2, en cada lección: armar con fichas + 3 drills orales que prepara la IA y que aceptan cualquier respuesta correcta); 4/3/2 y retelling en Live (fase 3).

## Fase 3: fluidez en la llamada (`/live`)

Dos ejercicios nuevos en el selector de la llamada, en inglés y catalán:

- **La misma historia, más rápido (4/3/2 adaptado)**: contar la misma historia tres veces
  en 90, 60 y 45 s. El reloj vive en la app (`fluencyClock`): al cerrar cada ronda manda
  una instrucción al coach (`sendInstruction`) y la ronda se tilda como objetivo. El coach
  se queda callado mientras la persona habla y al final dice qué sonó más fluido.
- **Escuchar y volver a contar (retell)**: el coach cuenta una historia corta (60–90
  palabras según el nivel), la persona la vuelve a contar, usa una frase de la historia
  y contesta dos preguntas.

El tema cambia cada día (`drillTheme`). En los ejercicios no se mandan objetivos de
situación, memoria ni focos al prompt: el prompt del ejercicio reemplaza al de charla.

El extra "Entrená el oído" del plan ahora va a `/listening` (tocar) en vez de dictado
(escribir).

Al tocar `LiveCall` el linter de React Compiler pasó a analizarlo entero y marcó patrones
viejos: refs leídas en el render (`lastWho`, `callId` como key, `goalsDoneRef`) y funciones
usadas antes de declararse. Se corrigieron (estado en lugar de ref, efecto para sincronizar,
tope de 15 min dentro del intervalo del cronómetro).
