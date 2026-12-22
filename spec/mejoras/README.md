# Mejoras

Desde el 22/12/2026 los cambios sobre lo que ya existe entran como **mejora** (rama `mejora/slug`) o como **fix** (rama `fix/slug`), no como features nuevas del roadmap. Cada mejora se anota acá con su PR; las fallas siguen en [`fixes-pendientes`](../fixes-pendientes/README.md).

| Id | Mejora | Rama · PR | Estado |
|---|---|---|---|
| M-01 | Seed con Recría completa: ingresos, pesajes, dietas por corral, egresos a servicio y feedlot, y muertes en Recría. Con eso el seed tiene muertes en las tres etapas. | #55 | hecha |
| M-02 | Precios del precargado de costos (025) con mejores fuentes. Detalle en [M-02-precios.md](M-02-precios.md). | #56 | hecha |
| M-03 | Seed con sanidad: tratamientos de Guachera con sus dosis dadas y dosis al nacer en las camadas. | #57 | en revisión |

## M-01 · Seed con Recría completa

El perfil `seed` ya cargaba 24 meses de Pre-parto y Guachera (`DatasetSeeder`), con muertes en las dos etapas, pero los egresados quedaban todos esperando Recría. `RecriaDatasetSeeder` (orden 200, después del de animales) los lleva por Recría:

- Tres dietas, una por corral: hembras en los corrales 1 y 2, machos en el 3. El corral 1 cambia de dieta hace 90 días.
- Ingresan a Recría el día siguiente al egreso de Guachera; los que egresaron en los últimos 10 días siguen esperando.
- Pesaje al ingreso y cada 30 días.
- Los machos salen a feedlot a los ~4 meses y las hembras a servicio a los ~10. Uno de cada 25 muere en Recría.

Para que las fechas sean del pasado, el ingreso y el egreso de Recría del puerto de animales reciben la fecha (`at`), como ya la reciben la muerte y el egreso de Guachera. Las pantallas pasan la hora actual, así que su comportamiento no cambia; la fecha no puede ser futura ni anterior al paso previo.

Con el reloj del 22/12/2026: 636 terneros, 432 ingresan a Recría, 258 egresan y 15 mueren ahí.

## M-03 · Seed con sanidad

Sin tratamientos, el costo de sanidad del seed salía solo de los 12 terneros activos de Pre-parto.

- **Dosis al nacer** (`DatasetSeeder`): DEXA a 7 de cada 10 terneros, Niketamida a 1 de cada 3 y Bisolvon a 1 de cada 4.
- **Tratamientos de Guachera** (`TreatmentDatasetSeeder`, orden 300). Pasan por la importación de tratamientos, así que siguen las reglas de la API y cada dosis vencida queda dada a su hora:
  - 4 de cada 10 terneros que pasaron por Guachera reciben uno de cuatro protocolos: neumonía, diarrea, coccidiosis o prevención. Uno de cada cinco de esos recibe un segundo, dos semanas después.
  - Cada tratamiento empieza y termina dentro de la estadía en Guachera.
  - Los terneros muertos quedan sin tratamiento: el puerto de animales no da la fecha de muerte, y una dosis posterior estaría mal.
- **Medicamentos:** son los que conoce la configuración de costos.
- **Cuentas con Postgres vacío:** 805 dosis al nacer, 234 tratamientos y 983 dosis dadas.
