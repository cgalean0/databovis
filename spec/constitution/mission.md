# Misión: DataBovis

DataBovis es el sistema web de gestión sanitaria y trazabilidad individual de terneros para las áreas de Pre-parto y Guachera de un establecimiento ganadero. Reemplaza fichas y agendas en papel por un historial digital único por animal, para que el veterinario decida con datos completos y el establecimiento reduzca errores de tratamiento y pérdida de información.

## Para quién

| Actor | Necesidad principal | Responsabilidad en el sistema |
|---|---|---|
| Personal de Pre-parto | Registrar rápido, desde el campo, las primeras 24 h del ternero. | Alta de nacimiento, atención primaria, tratamientos iniciales y bajas en Pre-parto. |
| Peón de Guachera | Consultar qué terneros están listos para trasladar y reportar impedimentos. | Lectura de la cola de traslado y registro de novedades; sin permisos clínicos. |
| Veterinario | Ver el historial completo y priorizar la agenda diaria. | Alta en Guachera, historial clínico, protocolos, tratamientos, raciones y egreso. |
| Encargado General | Entender la operación y la sanidad sin operar el día a día. | Lectura de KPIs y reportes globales. |

## Problema

- Pre-parto y Guachera registran en papel, en formatos separados y poco legibles.
- Buscar un tratamiento anterior obliga a revisar agendas manuscritas.
- La re-administración y los errores de dosis son un riesgo sanitario.
- No hay trazabilidad individual confiable ni indicadores operativos.
- La conectividad en el campo es intermitente.

## Qué construimos

### Demo 16/12/2026 (alcance activo)

Objetivo: mostrar una propuesta navegable del sistema, con la lógica principal de Pre-parto y Guachera implementada en frontend y en Spring Boot, **sin base de datos**.

- Alta de ternero en Pre-parto (registro de nacimiento/atención primaria).
- Baja de ternero en Pre-parto (registro de muerte/baja con motivo).
- Entrada a Guachera (recepción/admisión del ternero).
- Salida de Guachera (egreso o baja, según corresponda).
- Flujo visible de punta a punta para la demo, con estado en memoria (sin persistencia).

### v1.0 (producto completo, diferido)

- Traslado con cola y novedades del peón.
- Historial clínico cronológico completo.
- Protocolos sanitarios y agenda diaria.
- Cálculo automático de ración láctea.
- Parámetros diarios de Guachera.
- Inventario por área con descuento automático.
- Tablero de KPIs.

## Fuera de alcance

**Del demo 16/12:**

- Base de datos, Flyway, PostgreSQL, Redis y persistencia real.
- Inventario/farmacia.
- Reportes/KPIs, protocolos, agenda y parámetros diarios.
- Autenticación real y auditoría persistente.

**De la v1.0:**

- Corral de transición y recría.
- Asistencia, horarios o movimientos del personal.
- Modelos predictivos o inteligencia artificial.
- Facturación, contabilidad e integraciones con sistemas externos.
- Aplicación nativa. La web debe ser responsive para uso móvil en campo.

## Principios

1. **El animal es la unidad de trazabilidad.** Todo evento clínico, movimiento o consumo se referencia a un ternero.
2. **Nada se borra.** Las correcciones generan auditoría con fecha, hora y usuario (RNF-02).
3. **El veterinario es la autoridad clínica.** El sistema registra y ordena; no prescribe por su cuenta.
4. **La operación de campo manda.** Móvil primero, captura rápida y tolerancia a red intermitente (RNF-01, RNF-03).
5. **El spec es la fuente de verdad.** Si el código se desvía, se actualiza el spec o se corrige el código.
6. **Cambios pequeños y revisables.** Una feature, una rama, un PR.

## Criterios de éxito (v1.0)

- Cada ternero tiene un historial único consultable por identificador SENASA.
- El alta en Guachera queda registrada con fecha, hora y responsable.
- La agenda diaria ordena por prioridad clínica y antigüedad del tratamiento.
- El stock se descuenta al confirmar un tratamiento o consumo, y alerta bajo mínimo.
- El Encargado General obtiene KPIs filtrables por rango de fechas.
- Un corte de red o un reintento no genera registros duplicados.
