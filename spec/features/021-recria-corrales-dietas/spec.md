# Feature 021 — Corrales, dietas y lectura de comederos en Recría

| Campo | Valor |
|---|---|
| Estado | `propuesta` |
| Depende de | `feature/020-modulos-por-area` (módulo Recría en server y cliente) |
| Bloquea | — |
| Requisitos | Auditoría (RNF-02), responsive (RNF-01) |
| Rama sugerida | `feature/021-recria-corrales-dietas` |

## Pedido del usuario (verbatim)

> En recría cada animal va a estar asociado a un cierto corral, cada corral va a contener una dieta específica debido a la edad de animales, entonces estaría bueno diseñar para que el veterinario de la recría sepa que estan comiendo en que corral y poder ajustar las dietas de estos animales, es decir, que al recorrer cada uno de los corrales y revisar los comederos puedo puntuar que tanto comieron los animales y poder decidir si es necesario aumentar la ración o no.

Plano de los corrales que adjuntó el usuario: `plano-corrales.png` (12 corrales numerados del 1 al 12).

Decisiones del usuario (2026-12-20):

- Escala de lectura de comederos: "Lectura del 1 al 5", con "1 = vacío, 5 = lleno".
- Dieta: "Solo nombre y kg totales".
- Ajuste de la ración: "Lo decide el vet a mano".
- Asignación a corral: "Al ingresar + mover (Recommended)".
- Lectura de comederos: "Operario y vet (Recommended)".
- Plano: "A definir, me gustaría que se pueda tener una vision desde el satélite ya que nos permitiria tener corrales desparramados por el campo y los prodiamos ubicar facilmente. Ademas quiero agregar mas funcionalidades con estas vistas".
- Dietas: "El vet las da de alta".

## Contexto

Recría (feature 020) ya tiene ingreso, pesajes con ganancia diaria, bajas, egreso, sanidad y pedidos a farmacia. Pero no sabe **dónde** está cada animal ni **qué come**. Esta feature suma corrales, dietas y la lectura de comederos para que el vet de recría ajuste la ración de cada corral.

## Alcance

Incluye:

- Los 12 corrales de recría (Corral 1 a Corral 12), cada uno con su dieta actual.
- Dietas con nombre y kg de ración por animal por día.
- La asignación de cada animal a un corral, elegida al ingresar a recría, y los movimientos entre corrales con su historial.
- La lectura de comederos por corral (1 a 5), con historial.
- El cambio manual de la ración de un corral por parte del vet, con historial (quién, cuándo, de cuánto a cuánto, motivo).
- Una vista "Corrales" en el panel del vet de recría: cada corral con su dieta, cantidad de animales, ración total del día, última lectura y acciones.

No incluye:

- Ingredientes de la dieta ("Solo nombre y kg totales").
- Sugerencias o ajustes automáticos de ración ("Lo decide el vet a mano").
- Descuento de alimento de un stock.
- La vista satelital de los corrales. Queda "A definir" para una feature posterior, pero el modelo de corral ya guarda una ubicación opcional para soportarla (R-01).

## Reglas

### Corrales y animales

- **R-01** Recría arranca con 12 corrales numerados del 1 al 12 (plano adjunto). Cada corral tiene número, nombre y una ubicación geográfica opcional (polígono de coordenadas), prevista para la futura vista satelital con corrales "desparramados por el campo". En esta feature no se editan las ubicaciones.
- **R-02** Al ingresar un animal a recría, el vet elige el corral. Es obligatorio. Si falta, se rechaza el ingreso con "Elegí el corral del animal.".
- **R-03** El vet puede mover un animal a otro corral. Mover un animal al corral en el que ya está se rechaza. Cada movimiento queda en el historial del animal (fecha, corral de origen, corral de destino, quién).
- **R-04** Un animal que egresa o muere deja de contar en su corral.

### Dietas

- **R-05** Una dieta tiene un nombre (obligatorio) y los kg de ración por animal por día (mayor a 0).
- **R-06** Cada corral tiene una dieta actual, que la vet da de alta y asigna ("El vet las da de alta"). Hasta entonces el corral figura "Sin dieta". La ración total del día de un corral = kg por animal por día × cantidad de animales en el corral. Un corral sin animales tiene ración total 0.
- **R-07** El vet puede cambiar la dieta de un corral o ajustar sus kg por animal por día. El cambio pide un motivo y queda en el historial del corral (fecha, valor anterior, valor nuevo, quién, motivo).

### Lectura de comederos

- **R-08** Al recorrer un corral, el vet registra una lectura del 1 al 5, donde 1 = vacío y 5 = lleno. Se puede sumar una observación opcional. Un valor fuera de 1 a 5 se rechaza.
- **R-09** El panel muestra la última lectura de cada corral y su historial. Con esa información, el vet decide a mano si ajusta la ración (R-07). El sistema no sugiere ni cambia la ración solo.
- **R-10** La lectura de comederos la cargan el operario y la vet de recría. Las dietas, los cambios de ración y los movimientos de corral son solo de la vet. Una persona de otra área recibe 403.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | El panel del vet de recría muestra los 12 corrales con su dieta, sus animales y su ración total del día. | E2E |
| AC-02 | Ingresar un animal sin corral se rechaza con "Elegí el corral del animal.". Con corral 3, el animal aparece en el corral 3. | test server + E2E |
| AC-03 | Mover el animal del corral 3 al 5 lo saca del 3, lo suma al 5 y deja el movimiento en su historial. Moverlo al mismo corral se rechaza. | test server |
| AC-04 | Un corral con dieta "Recría inicial" de 4 kg/animal/día y 10 animales muestra una ración total de 40 kg/día. | test dominio + server |
| AC-05 | Una lectura 1 ("vacío") registrada en el corral 3 aparece como su última lectura y en su historial. Una lectura 0 o 6 se rechaza. | test server + E2E |
| AC-06 | El vet cambia la ración del corral 3 de 4 a 4,5 kg con el motivo "comederos vacíos". El historial muestra el valor anterior, el nuevo, quién, cuándo y el motivo. Un cambio sin motivo se rechaza. | test server + E2E |
| AC-07 | Un animal egresado o muerto deja de contar en su corral. | test server |

## Ajuste de farmacia (incluido en esta feature)

Pedido del usuario (verbatim): "El veterinario solo podrá pedir medicamentos para el area en el que se encuentra a cargo y nada más que eso, si un veterinario no está a cargo del area la opcion de esa area no le debe aparecer. Lo que quiero decir es que si un veterinario no está encargado de esa area directamente no pueda realizar el pedido."

- **R-11** Un vet solo puede crear pedidos a farmacia para las áreas que tiene a cargo. Otro destino se rechaza con "Solo podés pedir medicamentos para las áreas que tenés a cargo.". Reemplaza la regla "Las 3 + Tambo/Feedlot" de la feature 020.
- **R-12** La vista de pedidos del panel de un área ofrece solo esa área: no se muestran opciones de otras áreas.
- **AC-08** El Dr. Villalba (a cargo de Preparto y Guachera) pide para Guachera; un pedido suyo para Recría, Feedlot, Tambo 1 o Tambo 2 se rechaza. En el panel de Recría, la vet de recría ve solo "Medicamentos de Recría", sin selector de área.

## Contrato de la API (servidor `recria`)

Todas las rutas bajo `/api/v1/recria`. Las escrituras llevan `performedBy` (email), igual que el resto de recría, y se autorizan con `UsersPort` como los pesajes: personal de RECRIA. "Solo vet" = rol `VETERINARIO` con área `RECRIA`. Otra persona recibe 403.

| Método y ruta | Quién | Cuerpo | Respuesta |
|---|---|---|---|
| `GET /pens` | todos | — | `PenResponse[]` ordenados por número |
| `GET /diets` | todos | — | `DietResponse[]` ordenadas por nombre |
| `POST /diets` | solo vet | `{name, kgPerAnimalPerDay, performedBy}` | 201 `DietResponse` |
| `PUT /pens/{penId}/diet` | solo vet | `{dietId, kgPerAnimalPerDay, reason, performedBy}` | `PenResponse` |
| `GET /pens/{penId}/diet-changes` | todos | — | `DietChangeResponse[]`, más reciente primero |
| `POST /pens/{penId}/readings` | operario y vet de recría | `{score, note?, performedBy}` | 201 `ReadingResponse` |
| `GET /pens/{penId}/readings` | todos | — | `ReadingResponse[]`, más reciente primero |
| `POST /calves/{id}/admission` | como hoy | `{penId, performedBy}` (`penId` nuevo, obligatorio) | como hoy |
| `POST /calves/{id}/pen` | solo vet | `{penId, performedBy}` | `RecriaCalfResponse` |
| `GET /calves/{id}/pen-moves` | todos | — | `PenMoveResponse[]`, más reciente primero |

Formas:

- `PenResponse {id, number, name, location: string|null, diet: {id, name}|null, kgPerAnimalPerDay: number|null, animals: number, dailyRationKg: number, lastReading: ReadingResponse|null}`. `location` es un GeoJSON Polygon como texto, opcional, para la futura vista satelital; esta feature no lo edita. `dailyRationKg = kgPerAnimalPerDay × animals` (0 sin dieta o sin animales).
- `DietResponse {id, name, kgPerAnimalPerDay}`: los kg de la dieta son el valor sugerido al asignarla; la ración vigente vive en el corral.
- `DietChangeResponse {id, penId, fromDietName|null, fromKg|null, toDietName, toKg, reason|null, changedBy, changedAt}`.
- `ReadingResponse {id, penId, score, note|null, recordedBy, recordedAt}`.
- `PenMoveResponse {id, calfId, fromPenNumber|null, toPenNumber, movedBy, movedAt}`. El ingreso con corral registra el primer movimiento (`fromPenNumber` null).
- `RecriaCalfResponse` suma `penId|null` y `penNumber|null` (null para estadías previas a esta feature: "Sin corral").

Mensajes de error (400 salvo indicación):

- Ingreso sin corral: "Elegí el corral del animal."
- Corral inexistente: 404 "No existe el corral."
- Mover al mismo corral: "El animal ya está en ese corral."
- Lectura fuera de 1 a 5: "La lectura debe ser un número del 1 al 5."
- Dieta sin nombre: "El nombre de la dieta es obligatorio."
- kg no mayor a 0: "Los kg por animal por día deben ser mayores a 0."
- Cambio de ración sin motivo, cuando el corral ya tenía dieta: "Indicá el motivo del cambio." (la primera asignación no pide motivo).
- Dieta inexistente: 404 "No existe la dieta."

Datos: migración Flyway `V7__recria_pens.sql` con las tablas y los 12 corrales ("Corral 1" … "Corral 12", sin dieta). El seeder de demo asigna los terneros de demo en recría a corrales y crea dos dietas de ejemplo solo en el perfil `demo`.

## Preguntas abiertas

1. ~~Quién carga la lectura~~ Resuelta: operario y vet.
2. Vista satelital: queda "A definir" para una feature posterior, junto con las otras funcionalidades que el usuario quiere sumar a esas vistas.
3. ~~Dietas iniciales~~ Resuelta: el vet las da de alta.

## Referencias

- `spec/features/020-modulos-por-area/spec.md`: módulo Recría.
- `docs/arquitectura-por-areas.md`: secciones 7 a 9.
