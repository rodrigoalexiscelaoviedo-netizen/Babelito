# Versión nueva: la Torre (fase 1) — 2026-12-11

Rediseño en prueba detrás de un interruptor. La auditoría completa está en
`docs/auditoria-2026-12/index.html`.

## Interruptor
- `src/lib/uiVersion.ts`: `v1` (actual) o `v2` (Torre), guardado en `localStorage`
  (`babelito:ui`) y marcado en `<html data-ui>`. Arranca en `v1`.
- `UiVersionToggle` aparece en Perfil, en la puerta "Me" y en el menú lateral.
- Las dos versiones comparten datos. Lo que la v2 no rediseñó abre la pantalla actual.

## Qué cambia en v2
- **Inicio** (`pages/v2/TowerHome.tsx`): la torre (un piso por nivel MCER, el actual se
  llena de ladrillos), los 3 ladrillos del día (repaso o escucha, una sala de
  Situaciones, hablar) y un único botón. Con los tres puestos se cierra el día:
  `completeLesson` + 25 XP + celebración (una vez por día).
- **Un solo nivel**: el piso (A1–C1). El "Level 1 · Curious" del XP no se muestra; el XP
  queda como puntos.
- **Porcentaje del piso** = promedio de las metas que cuentan para subir en
  `levelLadder.ts` (máx. 95 % mientras falte alguna). Así coincide con la lista.
- **Progreso** (`pages/v2/ProgressLite.tsx`): torre, racha, XP, semana, metas para subir.
  El detalle completo en `/progress?detail=1`.
- **Sonido y vibración** (`lib/gameSound.ts`, `components/GameFeedback.tsx`): sonidos
  sintetizados con Web Audio (sin archivos) que siguen a los eventos de Maica
  (`cheer`, `oops`, `celebrate`). Se apagan desde el interruptor.
- Fondo liso, sin dibujos.

## Arreglos en las dos versiones
- Inicio ya no muestra el error técnico; `getTodayLesson` valida la fila insertada.
- Maica compañera: más chica en el celular y se esconde mientras se hace scroll.
