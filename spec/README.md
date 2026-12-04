# Spec-driven development en DataBovis

**Decisión:** el spec es la fuente de verdad. El código implementa el spec. Si el código y el spec se contradicen, se corrige uno de los dos de forma explícita; nunca se ignoran ambos.

## Para qué sirve

Este directorio mantiene el qué, el cómo y el estado de cada feature antes de escribir código. Permite que dos desarrolladores y los agentes trabajen sobre la misma línea, con alcance y criterios de aceptación explícitos.

El flujo de ramas, PRs, review y comunicación está en [`WORKFLOW.md`](WORKFLOW.md).

## Orden de lectura

Antes de implementar, leer en este orden:

1. `constitution/mission.md` — qué construimos y para quién.
2. `constitution/tech-stack.md` — stack, arquitectura, convenciones y estado real del código.
3. `constitution/roadmap.md` — orden, dependencias y estado de las features.
4. `features/<id>/spec.md` — alcance, criterios de aceptación y contratos.
5. `features/<id>/plan.md` — decisiones técnicas y archivos afectados.
6. `features/<id>/tasks.md` — checklist de implementación.
7. Código.

`product/proposal.md` es la propuesta funcional original (requisitos y máquina de estados). Se consulta, no se lee de punta a punta: cada `spec.md` ya trae lo que necesita.

## Estructura

```text
spec/
├── README.md
├── WORKFLOW.md
├── constitution/
│   ├── mission.md
│   ├── tech-stack.md
│   └── roadmap.md
├── product/
│   └── proposal.md
└── features/
    ├── _template/
    │   ├── spec.md
    │   ├── plan.md
    │   └── tasks.md
    └── 001-modelo-de-ternero-y-transiciones/
        ├── spec.md
        ├── plan.md
        └── tasks.md
```

Los folders de features se crean cuando la feature pasa a `especificada`. No se reservan carpetas vacías: el `roadmap.md` es la lista de lo que viene.

## Ciclo de vida de una feature

1. Copiar `features/_template/` a `features/NNN-slug/`.
2. Completar `spec.md`: problema, alcance, criterios de aceptación, contratos, modelo de datos y preguntas abiertas.
3. Revisión cruzada del spec. Sin spec aprobado por ambos, no se codifica.
4. Completar `plan.md`: enfoque, decisiones, archivos, migraciones, tests, riesgos y alternativas.
5. Descomponer el plan en `tasks.md`.
6. Implementar en una rama corta y marcar tareas a medida que se completan.
7. Abrir PR con evidencia. Actualizar el estado en `roadmap.md`.

## Estados

| Estado | Significado |
|---|---|
| `propuesta` | Idea o requisito sin spec. |
| `especificada` | `spec.md` completo y revisado. |
| `planeada` | `plan.md` y `tasks.md` completos. |
| `en implementación` | Rama activa con tareas en curso. |
| `en revisión` | PR abierto, pendiente de revisión cruzada. |
| `hecha` | Mergeada, verificada y con el estado actualizado. |
| `bloqueada` | Depende de una decisión o de otra feature; indicar el motivo. |
| `backlog` | Especificada, pero fuera del alcance inmediato. |

## Reglas para agentes

- Leer la constitución y el spec de la feature antes de tocar código.
- No inventar requisitos. Si falta información, agregarla a `Preguntas abiertas` y preguntar.
- No cambiar el alcance sin actualizar `spec.md`.
- No importar paquetes `internal` de otra feature. Usar solo el contrato público.
- No editar migraciones Flyway existentes. Crear una nueva.
- No agregar dependencias nuevas sin justificarlo en `plan.md`.
- Toda mutación clínica o de stock debe ser auditable (RNF-02) e idempotente cuando corresponda (RNF-03).
- Actualizar `tasks.md` al terminar cada tarea.
- Registrar decisiones en `plan.md`: contexto, alternativas y consecuencias.
- Al terminar, ejecutar los comandos de verificación y pegar la evidencia en el PR.

## Flujo de dos desarrolladores

Ramas, tamaño de PR, review, merge y comunicación están en [`WORKFLOW.md`](WORKFLOW.md). Acá sólo lo que afecta al spec:

- Una feature puede necesitar varios PRs; cada uno referencia la feature y actualiza su `tasks.md`.
- El spec se revisa antes del código; el código se revisa antes del merge.
- Si ambos tocan la misma feature, acordar primero el contrato y dividir por capas o por tareas.
- Si el código contradice el spec, detener la implementación y actualizar el spec primero.

## Definition of Done

Una feature está `hecha` cuando:

- [ ] `spec.md` y `plan.md` están aprobados y actualizados.
- [ ] `tasks.md` está completo y sin tareas abiertas.
- [ ] Hay migración Flyway si la feature persiste datos (el demo en memoria es la excepción documentada).
- [ ] Los tests backend pasan (`./mvnw test`).
- [ ] El contrato OpenAPI está actualizado.
- [ ] El frontend está conectado o explícitamente fuera de alcance.
- [ ] No hay imports a `internal` de otra feature (ArchUnit verde).
- [ ] El build del frontend pasa (`pnpm build`), si aplica.
- [ ] El estado en `roadmap.md` es `hecha`.
- [ ] El PR tiene resumen, evidencia y riesgos residuales.

## Fuente original

La propuesta funcional está versionada en `product/proposal.md`. Es la fuente de requisitos; cuando una feature se especifica, los requisitos relevantes se copian a su `spec.md` y la propuesta no se edita para acomodar el código.
