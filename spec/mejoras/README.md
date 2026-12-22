# Mejoras

Desde el 22/12/2026 los cambios sobre lo que ya existe entran como **mejora** (rama `mejora/slug`) o como **fix** (rama `fix/slug`), no como features nuevas del roadmap. Cada mejora se anota acá con su PR; las fallas siguen en [`fixes-pendientes`](../fixes-pendientes/README.md).

| Id | Mejora | Rama · PR | Estado |
|---|---|---|---|
| M-01 | Seed con Recría completa: ingresos, pesajes, dietas por corral, egresos a servicio y feedlot, y muertes en Recría. Con eso el seed tiene muertes en las tres etapas. | #55 | hecha |
| M-02 | Precios del precargado de costos (025) con mejores fuentes. Detalle en [M-02-precios.md](M-02-precios.md). | #56 | hecha |
| M-03 | Seed con sanidad: tratamientos de Guachera con sus dosis dadas y dosis al nacer en las camadas. | #57 | hecha |
| M-04 | Tablero de mortalidad con Recría, comparación por etapa y sin proyección de desleche; seed con muertes en todas las semanas de vida y en Recría todos los meses. | `mejora/tablero-mortalidad` | en revisión |
| M-05 | Administración más simple: sin Pre-parto en el menú, histogramas de Por animal con barras lado a lado y sin aclaraciones de más, e historial de precios más legible. | `mejora/tablero-mortalidad` | en revisión |

## M-01 · Seed con Recría completa

El perfil `seed` ya cargaba 24 meses de Pre-parto y Guachera (`DatasetSeeder`), con muertes en las dos etapas, pero los egresados quedaban todos esperando Recría. `RecriaDatasetSeeder` (orden 200, después del de animales) los lleva por Recría:

- Tres dietas, una por corral: hembras en los corrales 1 y 2, machos en el 3. El corral 1 cambia de dieta hace 90 días.
- Ingresan a Recría el día siguiente al egreso de Guachera; los que egresaron en los últimos 10 días siguen esperando.
- Pesaje al ingreso y cada 30 días.
- Los machos salen a feedlot a los ~4 meses y las hembras a servicio a los ~10. Uno de cada 25 muere en Recría (uno de cada 8 desde M-04).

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

## M-04 · Tablero de mortalidad con Recría

Cambios pedidos el 22/12/2026 sobre el tablero de salud de Administración (feature 007, cuyo `spec.md` se actualizó):

- **Se quitaron** las tarjetas “Salen esta semana” y “Próximos 30 días” y la “Proyección de deslechado”, con su cálculo (`proyeccionDesleche`).
- **Recría entra en la mortalidad:**
  - La mortalidad general y las causas cuentan también las muertes en Recría.
  - Recría tiene su tarjeta en el detalle por etapa: “Ingresaron X / Murieron Y” y causas.
  - El gráfico por semanas de vida suma la serie Recría.
  - Cada tarjeta del detalle por etapa (Pre-parto, Guachera y Recría) se compara con el período anterior, igual que la mortalidad general. La variación va en rojo si la mortalidad sube y en verde si baja.
  - Una muerte es de Recría si ocurre en o después del último ingreso a Recría. Esa fecha sale del evento `RECRIA_ADMITTED` del detalle del ternero, así que el panel ahora pide el detalle de los terneros en Recría o que egresaron de ella, en lotes de 16.
- **Seed con muertes en todas las semanas de vida:**
  - Cada camada tiene 40 nacimientos (antes 26).
  - Cada camada tiene una muerte en Guachera en cada semana de vida, de la 1 a la 9+, a edades fijas (4, 10, 17, …, 56 días) y en posiciones fijas de la camada. Como las camadas nacen cada 30 días, cualquier ventana de 30 días tiene muertes en todas las semanas.
  - En Recría muere uno de cada 8 (antes 25), entre 15 y 75 días después de ingresar, así que cada uno de los últimos seis meses tiene al menos 3 muertes en Recría.
- **Cuentas con Postgres vacío:** 972 terneros; Recría con 615 ingresos, 352 egresos y 72 muertes (entre 3 y 4 por mes); 309 tratamientos. En las últimas cuatro ventanas de 30 días hay muertes en las semanas 1 a 9+.
- **Para verlo en un stack que ya tenía datos** hay que empezar con la base vacía, porque los seeders no hacen nada si ya hay terneros.

## M-05 · Administración más simple

Pedido del 22/12/2026. Va en la misma rama que M-04, que junta los cambios en un solo PR.

- **Menú:** se quitó «Pre-parto» de Administración. La vista repetía la del partero y el panel general ya cuenta la mortalidad de Pre-parto. Con ella se fue la carga de los terneros de Pre-parto que solo usaba esa vista.
- **Por animal (026, D-09):**
  - En los histogramas, hembras y machos van en barras lado a lado y no apiladas: así se comparan alturas desde la misma base.
  - Se quitaron dos aclaraciones del costo total que no hacían falta: «Los más viejos cuestan más» y la cantidad de terneros. Las demás aclaraciones quedan.
- **Historial de precios (025, D-07):** cada cambio muestra con su rótulo el valor anterior, el nuevo (destacado), desde cuándo rige y el motivo.
  - Antes iba todo en una línea chica de texto monoespaciado («— → $ 559,41 · vigente desde…»).
  - Si no había valor anterior dice «Sin valor».
  - Una serie de IPC entera no muestra valores sueltos.
  - Lo más actual va arriba. Los valores precargados se cargan todos en el mismo momento, así que entre ellos manda la vigencia más reciente; antes quedaba el orden de carga y arriba aparecía el IPC desde 2024.
