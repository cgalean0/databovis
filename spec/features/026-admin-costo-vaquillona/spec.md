# Feature 026 — Admin: costo por animal y de vaquillona hasta la primera inseminación

| Campo | Valor |
|---|---|
| Estado | `en implementación` |
| Depende de | 025 (precios), 020 (Recría), 021 (dietas por corral), 024 (tratamientos y plan de leche) |
| Bloquea | — |
| Requisitos | RNF-01 (responsive) |
| Rama sugerida | `feature/026-admin-costo-vaquillona` |

## Contexto

La 008 calcula un costo del período por etapa (Preparto y Guachera) y lo divide por los egresos. No muestra el costo de un animal en particular, no cubre Recría y no responde cuánto cuesta llegar a una vaquillona lista para servicio.

Con los precios de 025, esta feature calcula cuánto costó cada animal en cada etapa, multiplicando los precios vigentes por el tiempo que estuvo vivo en ella, y cuánto cuesta producir una vaquillona hasta la primera inseminación.

Forma parte de la **propuesta final** que se presenta al cliente.

## Pedido del usuario

> Cuánto cuesta producir una vaquillona para preñar.

> Hasta la primera inseminación.

> Esto se calcula sobre hembras y machos, menos la inseminación, que no tiene sentido para el macho.

> Los costos de iniciador no, de dieta sí y de inseminación no.

> El costo por vaquillona lograda sólo contempla las vivas.

> La recría no tiene tiempo: es por el peso que gana el animal, y no hay un estimativo de cuánto es ese peso para que sea suficiente para irse. Por ahora eso no tiene regla; se le va a preguntar al cliente.

> Mostrar las dos cosas: un simulador teórico y el costo real por animal.

## Alcance

Incluye:

- **Costo real por animal** (hembras y machos), por etapa: Preparto, Guachera y Recría. Nominal y ajustado por inflación (D-05 de 025). Se calcula por animal, pero la pantalla no lista los animales uno por uno: muestra cómo se reparten los costos (D-09).
- **Costo de la vaquillona hasta la primera inseminación**: promedio de las hembras que llegaron al servicio.
- **Gasto del período por sexo** (pedido del usuario, 21/12/2026): cuánto se gastó en el período elegido en hembras y en machos, en total y por animal (D-08).
- **Producción con los precios de 025** (T16, aprobado por el usuario el 22/12/2026): la pestaña Producción calcula con el costo por animal de esta feature, no con las constantes de la 008 (D-12).
- **Simulador teórico**: costo esperado de una hembra y de un macho con duraciones estándar y los precios vigentes de hoy.
- Ubicación en Administración: sección "Costos por animal", junto a la configuración de 025.

No incluye:

- Cargar costos por animal (los precios son generales, 025).
- Una regla de salida de Recría por peso o por tiempo (no existe; P-01).
- Registrar inseminaciones o preñez (no hay ese registro; ver D-03).
- Cambios en Preparto, Guachera, Recría ni en el servidor (salvo lo que se decida en P-05).

## Decisiones propuestas

- **D-01 Costo de un animal = precio vigente × consumo de cada día que estuvo vivo en cada etapa.**
  - Preparto: del nacimiento al ingreso a Guachera.
  - Guachera: del ingreso al egreso de Guachera (incluye el paso por Transición hasta el ingreso a Recría).
  - Recría: del ingreso a Recría a su egreso, muerte o hoy.
  - Se corta en la muerte, en el egreso o en el día de hoy si sigue activo.
- **D-02 Consumo diario por rubro** (los rubros los define 025):
  - Leche: litros por día de la tabla de consumo según sexo y semana en Guachera (`consumption.ts`; los machos se alimentan en grupos de 12, así que se divide por 12; en el recibidor, 2 L por toma y 2 tomas). No se usan los atrasos por ternero (P-03, resuelta: ver deuda DT-01).
  - Sanidad: cada dosis **dada** del animal valorada con `doseCost` de 025 (precio del medicamento cruzado con la dosis; respaldo por promedio marcado como estimado).
  - Dieta de Recría: kg por animal y día de la dieta del corral donde estaba ese día × precio por kg de esa dieta (o el genérico). Se reconstruye con los movimientos de corral y los cambios de dieta (021).
  - No se suman iniciador ni inseminación (decisión del usuario, 21/12/2026).
- **D-03 Fin del recorrido de la vaquillona.** No existe un registro de inseminación. Se toma como "primera inseminación" el **egreso de Recría con destino `SERVICIO`** (R-15 de 020), que ya existe. El costo de la inseminación no se suma: el recorrido termina en ese egreso.
- **D-04 Vaquillona lograda = solo las vivas.** El costo por vaquillona es el promedio del costo de las hembras que llegaron al servicio. Lo gastado en las que murieron **no** se les suma; se muestra aparte como pérdida por mortalidad (como D-007 y D-008 de la 008).
- **D-05 Machos.** Mismo cálculo. Su recorrido termina en el egreso (por ejemplo a Feedlot) o en la muerte.
- **D-06 Simulador.** Duraciones estándar del código: Preparto 1 día; Guachera 56 días (`EXIT_WINDOW_DAYS` de `CalfServiceImpl`). Recría **no tiene duración estándar** (P-01): el simulador pide los días de Recría como dato de entrada, sin valor por defecto, y lo aclara en pantalla.
- **D-07 Dato incompleto no es cero.** Si falta un precio, el IPC de un mes o una fecha del animal, ese importe se muestra como incompleto. No se suma como $0 (criterio de la 008).
- **D-09 Distribución en lugar de la lista** (pedido del usuario, 21/12/2026): al administrador no le interesa el costo de cada ternero.
  - **Extremos:** para cada sexo, el animal que más costó y el que menos.
  - **Histogramas:** dos, lado a lado, con la cantidad de terneros y su porcentaje en cada rango de costo, para ver dónde se agrupan. Se filtran por sexo.
    - *Costo total:* hasta hoy, el egreso o la muerte.
    - *Por sexo:* en cada rango, una barra de hembras (rosa) y una de machos (azul), lado a lado y no apiladas (M-05), con leyenda. Así se ve que cada pico del costo por día es un sexo.
    - *Ejes con nombre:* el vertical es la cantidad de terneros; el horizontal, el costo que mide cada gráfico.
    - *Costo por día de vida:* el total dividido los días de vida (mínimo un día). Compara terneros de distinta edad.
  - **Pre-parto:** los que siguen ahí no tienen costo todavía y quedan fuera de los extremos y los gráficos.
  - **Animales incompletos (D-07):** quedan fuera del gráfico y se avisa cuántos son.
- **D-10 Costo por etapa** (pedido del usuario, 21/12/2026): una tarjeta por etapa (Pre-parto, Guachera, Recría) con el promedio de los animales que pasaron por ella, filtrado por sexo como los histogramas.
  - **Medida principal:** costo por día de la etapa. Pre-parto dura horas, así que ahí se muestra por animal.
  - **Composición:** qué parte es leche, sanidad y dieta.
  - **Incompletos (D-07):** una etapa con un dato faltante no se suma y se cuenta aparte.
- **D-11 Costo por semana de vida** (pedido del usuario, 21/12/2026): cuánto cuesta un ternero en cada semana desde que nació, por sexo y con el mismo filtro.
  - **Semana 1:** el día de campo del nacimiento y los seis siguientes.
  - **Solo semanas completas:** si hoy, el egreso o la muerte caen dentro de una semana, esa semana no cuenta para ese ternero, para no bajar el promedio.
  - **Medidas:** la franja va del percentil 10 al 90 (el 80 % de los terneros cuesta entre esos valores) y la línea es la mediana.
  - **Corte:** se muestran las semanas mientras al menos 5 terneros las hayan terminado.
- **D-12 Producción usa el costo por animal** (T16, 22/12/2026). La tarjeta de la 008 se calculaba con constantes de referencia (6 L de leche por día, iniciador), sin sanidad ni Recría, y descartaba todo el período si un ternero había pasado a Recría. Ahora usa el gasto diario de cada animal de esta feature, con los precios de 025. Se conservan las tres tarjetas y las reglas D-006 a D-008 de la 008, ampliadas con Recría:
  - **Costo del período (D-006):** lo gastado en los días del período, por etapa (Pre-parto, Guachera, Recría) y por rubro (leche, sanidad, dieta). Nominal.
  - **Pérdida por mortalidad (D-007, D-008):** los animales que murieron en el período, con todo lo que costaron desde que nacieron. No se suma al costo del período.
  - **Costo por ternero egresado (D-003):** por etapa. Pre-parto y Guachera del período dividido los terneros que salieron de Guachera en el período; Recría del período dividido los que salieron de Recría. Sin egresos no se divide.
  - **Incompletos (D-07):** un animal con un importe faltante no se suma y se avisa cuántos son.
  - `productionCosts.ts` y las constantes que solo usaba la tarjeta se borran. `referencias` queda, porque son los precios iniciales de 025.
- **D-08 Gasto del período por sexo.** El período es el mismo de Administración (último mes, 6 meses o año, hasta hoy).
  - **Gasto del período:** lo que costaron, en los días de ese período, los animales que estuvieron en el campo, separado en hembras y machos (nominal).
  - **Por animal:** ese gasto dividido por los animales de cada sexo que estuvieron algún día del período.
  - **Animales con un dato incompleto:** no se suman y se informa cuántos son (D-07).

## Reglas

- R-01: Los días de cada etapa se cuentan en fracción de día, recortados a nacimiento, ingreso, egreso, muerte y hoy, igual que `productionCosts.ts`.
- R-02: Cada día se valora con el precio vigente ese día (025, R-04).
- R-03: Costo ajustado = suma de los costos de cada mes llevados a pesos del último mes con IPC (025, D-05).
- R-04: Una hembra entra en el promedio de vaquillona solo si tiene un egreso de Recría con destino `SERVICIO`. Si ninguna llegó, se muestra "Sin vaquillonas en servicio" y no se divide.
- R-05: El simulador usa los precios vigentes de hoy y no necesita animales registrados.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | El administrador ve, por sexo, el animal que más costó y el que menos, y dos histogramas, por costo total y por costo por día de vida, con cuántos terneros (y qué porcentaje) caen en cada rango (D-09). | Test de cálculo + manual |
| AC-02 | Un animal muerto muestra el costo hasta su muerte y no entra en el promedio de vaquillona. | Test de cálculo |
| AC-03 | El promedio de vaquillona usa solo hembras egresadas de Recría a `SERVICIO`. | Test de cálculo |
| AC-04 | Si un animal cambia de corral o su corral cambia de dieta, cada día de Recría usa los kg y el precio de la dieta de ese día. | Test de cálculo |
| AC-05 | Si un precio cambia a mitad de la estadía, los días anteriores usan el precio viejo y los posteriores el nuevo. | Test de cálculo |
| AC-06 | El simulador calcula hembra y macho con los días de Recría que ingresa el usuario; sin ese dato, no muestra el total de Recría. | Test + manual |
| AC-07 | Con un precio o un IPC faltante, el importe se marca incompleto y no se suma como $0. | Test de cálculo |
| AC-08 | Usable a 360 px, tablet y escritorio. | Manual |
| AC-09 | Pruebas de Node y `pnpm build` en verde. | Comando |
| AC-10 | La pestaña Por animal muestra, para el período elegido, el gasto total y por animal de hembras y de machos. Solo cuentan los días dentro del período, y los animales incompletos quedan afuera con aviso. | Test de cálculo + manual |
| AC-11 | Para cada etapa, el administrador ve el costo por día (por animal en Pre-parto), el promedio por animal y qué parte es leche, sanidad y dieta, filtrado por sexo (D-10). | Test de cálculo + manual |
| AC-12 | Para cada semana de vida, el administrador ve entre qué valores cuesta el 80 % de los terneros y la mediana, por sexo, y cuántos terneros la terminaron (D-11). | Test de cálculo + manual |
| AC-13 | La pestaña Producción muestra el costo del período por etapa y rubro, la pérdida por mortalidad y el costo por ternero egresado por etapa, con los precios de 025, aunque haya terneros en Recría (D-12). | Test de cálculo + manual |

## Contrato de API

No hay endpoints nuevos. Se leen los existentes:

| Dato | Endpoint |
|---|---|
| Animales, sexo, nacimiento, ingreso a Guachera, egreso, muerte | `GET /api/v1/calves`, `GET /api/v1/calves/{id}` |
| Ingreso y egreso de Recría con destino | `GET /api/v1/calves/{id}/events` (`RECRIA_ADMITTED`, `RECRIA_EXITED`). El destino solo está en el texto de la nota (`"Egreso de Recría: Servicio / vaquillona"`, `CalfServiceImpl.exitRecria`); ver P-05 |
| Corral y dieta en Recría | `GET /api/v1/recria/calves/{id}/pen-moves`, `GET /api/v1/recria/pens/{penId}/diet-changes` |
| Dosis de tratamientos | `GET /api/v1/treatments?calfId=` |

## Modelo de datos

No aplica.

## Restricciones no funcionales

- Auditoría (RNF-02): no aplica; solo lectura.
- Idempotencia/offline (RNF-03): no aplica.
- Responsive (RNF-01): 360 px, tablet y escritorio.
- Rendimiento: leer eventos y tratamientos por animal son varias llamadas por animal. Se hacen en lotes, como en la 008 (lotes de 8) y con corte temporal fijo al cargar.

## Preguntas abiertas

1. **P-01 (cliente) Salida de Recría.** ¿Con qué peso (o edad) una hembra está lista para la primera inseminación? Hasta tener la respuesta, el simulador pide los días de Recría a mano y no hay alerta de "lista para servicio".
2. **P-02** ¿Alcanza con tomar el egreso de Recría a `SERVICIO` como primera inseminación (D-03), o hace falta registrar la inseminación con su fecha? Registrarla sería otra feature con cambio en el servidor.
3. ~~**P-03**~~ **Resuelta (21/12/2026, decisión del usuario):** la leche se calcula con la tabla estándar. Los atrasos de alimentación que carga el veterinario (024) quedan afuera por ahora. Ver la deuda DT-01.
4. **P-04** ¿Se muestra también un costo por vaquillona que reparta las pérdidas, como dato aparte? Hoy D-04 lo deja afuera, a pedido tuyo.
5. **P-05** El destino del egreso de Recría no viaja como dato propio: solo aparece en el texto de la nota del evento. Leerlo del texto se rompe si cambia la etiqueta. Propuesta: agregar el destino como campo del evento o de la respuesta del ternero, en un PR chico del servidor sin migración nueva si cabe en la columna existente. ¿Se acepta ese cambio en el servidor dentro de esta feature?

## Deuda pendiente

- **DT-01 Historial de los atrasos de alimentación** (anotada el 21/12/2026, a pedido del usuario).
  - **Hoy:** el servidor guarda un solo atraso por ternero, el último (`guachera_feeding_delay`: semanas, quién y cuándo). Si el veterinario lo cambia (por ejemplo, 1 semana, después 3, después sin atraso), se pierden los valores anteriores y desde cuándo rigió cada uno.
  - **Impacto en el costo:** la leche se calcula con la tabla estándar, sin atrasos. Según la semana en que se pone, un atraso suma o resta leche. Ejemplo: una hembra con 2 semanas de atraso desde el día 22 toma 322 L en lugar de 308 L (+14 L, unos $7.832 a $559,41 el litro).
  - **Qué hace falta:** guardar cada cambio de atraso como un registro con fecha, sin pisar el anterior. Es una migración nueva de Flyway y un PR del servidor. Después, el costo de la leche usa, para cada día, el atraso vigente ese día.
  - **Límite:** solo corrige los atrasos que se carguen después del cambio. Los anteriores siguen sin historial.

## Referencias

- `spec/features/025-admin-configuracion-costos/spec.md`.
- `spec/features/008-admin-costo-produccion-ternero/spec.md` (D-006 a D-008).
- `spec/features/020-modulos-por-area/spec.md` (R-11 a R-15).
- `client/src/utils/productionCosts.ts`, `client/src/utils/consumption.ts`, `client/src/modules/guachera/domain/milkOrder.ts`.
- `server/.../animals/internal/service/impl/CalfServiceImpl.java` (`EXIT_WINDOW_DAYS`, `RECRIA_EXITED`).
