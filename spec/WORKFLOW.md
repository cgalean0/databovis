# Flujo de trabajo — dos desarrolladores

Regla base: `dev` siempre arranca y pasa tests. Todo cambio de código entra por PR (con destino a `dev`) con una aprobación del otro. Nada de procesos que no se puedan cumplir un martes a la noche.

## Ramas

- `dev`: integración. Las ramas salen de `dev` y los PR apuntan a `dev`. Nadie pushea directo.
- `master`: demo-ready. Nadie pushea directo.
- `feature/NNN-slug` para una feature del roadmap. `mejora/slug` para mejorar lo que ya existe ([`spec/mejoras`](mejoras/README.md)). `fix/slug`, `docs/slug`, `chore/slug` para el resto.
- Vida corta: si una rama no cierra en ~3 días, se parte.
- Antes de pedir review: `git fetch && git rebase origin/dev`.

## PR: cuándo sí y cuándo no

| Cambio | PR | Aprobación |
|---|---|---|
| `server/` o `client/` (lógica, UI, configuración) | sí | 1, el otro |
| `spec/` que cambia alcance o contrato | sí | 1 |
| Docs o typos ≤ 20 líneas | directo a `dev` | avisar en el chat |
| Migraciones o dependencias nuevas | sí | 1 + justificación en el `plan.md` |

Nadie aprueba su propio PR. El autor mergea después de la aprobación.

## Tamaño

- Objetivo: **≤ 400 líneas cambiadas** (agregadas + borradas), revisable en ≤ 60 minutos.
- Si supera 400: partir por unidad de trabajo que deje `dev` verde. Se mergea el PR 1 y el PR 2 sale de `dev` actualizado. **No usamos cadenas de ramas**: con dos personas cuesta más de lo que ahorra.
- Excepción: `package-lock.json`, código generado y migraciones. Se marca `size:exception` en el PR y se revisa igual.
- No se recorta código, tests ni docs para entrar en el número.

## Commits

- Conventional Commits en inglés: `feat(animals): add calf state machine`.
- Un commit = una unidad que se entiende sola. Tests y docs van con el cambio que verifican.
- Sin atribución de IA ni `Co-Authored-By`.

## PR: qué lleva

- Título igual al commit principal.
- Qué y por qué, en 2–4 líneas.
- Feature del roadmap (`001`, `002`…) y link al `spec.md`.
- Cómo probarlo: comando exacto o pasos.
- Captura si toca UI.
- Checklist: tests verdes, `tasks.md` actualizado, `spec.md` actualizado si cambió el contrato.

## Review

- El revisor mira contrato, lógica y tests. El estilo lo resuelve el formateador, no la review.
- Comentarios bloqueantes o `nit:`. Los `nit:` no bloquean.
- SLA: mismo día. Si bloquea el demo y pasaron 24 h, se avisa por WhatsApp.
- Desacuerdo de diseño → se resuelve en el `spec.md` con una decisión `D-00x`, no en el PR.

## Merge

- Squash merge y borrar la rama.
- Actualizar `roadmap.md` (estado de la feature) en el mismo PR o inmediatamente después.
- Si `dev` se movió: rebase. No mergear `dev` dentro de la rama.

## Comunicación

- **PR** = discusión técnica del cambio.
- **`spec.md`** = alcance y decisiones. Si no está ahí, no existe.
- **Issue de GitHub** = bloqueo o tarea que no pertenece a una feature (ej. "falta H2 en la máquina del demo").
- **Sync diario de 10 minutos**: qué cerré, qué sigue, qué me bloquea. El resto es asíncrono.
- No se toman decisiones de arquitectura por chat sin dejarlas después en el spec.

## Cierre del demo

- Congelar `master` el 15/12 a las 20:00. Sólo entran fixes del guion.
- Ensayo final con `SPRING_PROFILES_ACTIVE=dev,demo` en la máquina de presentación.
