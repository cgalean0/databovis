# Mejoras

Desde el 22/12/2026 los cambios sobre lo que ya existe entran como **mejora** (rama `mejora/slug`) o como **fix** (rama `fix/slug`), no como features nuevas del roadmap. Cada mejora se anota acá con su PR; las fallas siguen en [`fixes-pendientes`](../fixes-pendientes/README.md).

| Id | Mejora | Rama · PR | Estado |
|---|---|---|---|
| M-01 | Seed con Recría completa: ingresos, pesajes, dietas por corral, egresos a servicio y feedlot, y muertes en Recría. Con eso el seed tiene muertes en las tres etapas. | `mejora/seed-recria` | en revisión |
| M-02 | Precios del precargado de costos (025) con mejores fuentes. | — | pendiente |

## M-01 · Seed con Recría completa

El perfil `seed` ya cargaba 24 meses de Pre-parto y Guachera (`DatasetSeeder`), con muertes en las dos etapas, pero los egresados quedaban todos esperando Recría. `RecriaDatasetSeeder` (orden 200, después del de animales) los lleva por Recría:

- Tres dietas, una por corral: hembras en los corrales 1 y 2, machos en el 3. El corral 1 cambia de dieta hace 90 días.
- Ingresan a Recría el día siguiente al egreso de Guachera; los que egresaron en los últimos 10 días siguen esperando.
- Pesaje al ingreso y cada 30 días.
- Los machos salen a feedlot a los ~4 meses y las hembras a servicio a los ~10. Uno de cada 25 muere en Recría.

Para que las fechas sean del pasado, el ingreso y el egreso de Recría del puerto de animales reciben la fecha (`at`), como ya la reciben la muerte y el egreso de Guachera. Las pantallas pasan la hora actual, así que su comportamiento no cambia; la fecha no puede ser futura ni anterior al paso previo.

Con el reloj del 22/12/2026: 636 terneros, 432 ingresan a Recría, 258 egresan y 15 mueren ahí.
