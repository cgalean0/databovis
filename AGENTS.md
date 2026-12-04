# Instrucciones para agentes

Este repositorio usa spec-driven development. Antes de escribir código:

1. Leer `spec/constitution/mission.md`.
2. Leer `spec/constitution/tech-stack.md`.
3. Leer `spec/constitution/roadmap.md`.
4. Leer el `spec.md`, `plan.md` y `tasks.md` de la feature activa.
5. Seguir `spec/WORKFLOW.md` (ramas, PRs, review) y las reglas de `spec/README.md`.

## No negociables

- No pushear directo a `master`: todo cambio de código entra por PR con una aprobación del otro.
- Un PR no supera ~400 líneas cambiadas; si las supera, se parte por unidad de trabajo.
- No importar paquetes `internal` de otra feature. Usar el contrato público.
- Flyway es dueño del esquema. No editar migraciones existentes; crear una nueva.
- No agregar dependencias nuevas sin justificarlo en el `plan.md`.
- No cambiar el alcance de una feature sin actualizar su `spec.md`.
- Si el código y el spec se contradicen, detenerse y preguntar. No inventar requisitos.
- Toda mutación clínica o de stock debe ser auditable e idempotente cuando corresponda.
- Actualizar `tasks.md` al completar cada tarea.

## Estado actual

El frontend es un prototipo con datos en memoria y login mock. El backend sólo implementa `inventory`. No asumir que las pantallas están conectadas a la API.

## Objetivo inmediato

Demo del 16/12/2026: alta y baja en Pre-parto, entrada y salida de Guachera. El backend corre con `SPRING_PROFILES_ACTIVE=dev,demo` (H2 en memoria, sin Flyway) y el frontend conserva el mock. Sin base de datos ni inventario. Ver `spec/constitution/roadmap.md`.
