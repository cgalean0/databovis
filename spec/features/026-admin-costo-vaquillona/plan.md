# Plan — Feature 026: costo por animal y de vaquillona

## Enfoque

Submódulo `costoAnimal` dentro del módulo `admin` del cliente. Un dominio puro arma la línea de tiempo de cada animal (etapas y días) y la valora con los precios vigentes de 025. Un cargador lee las APIs existentes en lotes. Dos vistas: costos reales por animal y simulador. El servidor no cambia, salvo que se acepte P-05.

## Cambios por capa

### Backend

Ninguno, salvo P-05: exponer el destino del egreso de Recría como dato propio (hoy solo va en el texto de la nota del evento). Si se acepta, es un PR chico aparte, con su prueba.

### Frontend

Todo dentro de `client/src/modules/admin/costoAnimal/`. Cumple la regla de límites de 020 (`client/src/modules/boundaries.test.ts`): de otros módulos solo se importa su `index.ts`.

| Capa | Archivo | Responsabilidad |
|---|---|---|
| Dominio | `domain/timeline.ts` | A partir de fechas y eventos, arma las etapas del animal (Preparto, Guachera, Recría) con inicio, fin y motivo de cierre (muerte, egreso, hoy). D-01, R-01 |
| Dominio | `domain/dailyConsumption.ts` | Consumo por día y rubro: litros de leche según sexo y semana, dosis dadas ese día y kg de la dieta del corral. D-02 |
| Dominio | `domain/animalCost.ts` | Valora cada día con el precio vigente (`priceAt` de 025) y suma por etapa; nominal y ajustado (`toTodayPesos` de 025). Marca incompleto si falta un dato. D-07, R-02, R-03 |
| Dominio | `domain/heiferAverage.ts` | Promedio de vaquillona sobre hembras vivas egresadas a `SERVICIO` y pérdida por mortalidad aparte. D-04, R-04 |
| Dominio | `domain/simulator.ts` | Costo teórico de hembra y macho con duraciones estándar y días de Recría ingresados. D-06, R-05 |
| Datos | `data/loadCostRecords.ts` | Lee animales, eventos y tratamientos en lotes de 8, con corte temporal fijo; reutiliza el patrón de `modules/admin/data/adminRecords.ts` |
| Hook | `hooks/useAnimalCosts.ts` | Carga, estado de error parcial y resultados para la vista |
| Vista | `views/AnimalCostsView.tsx` | Tarjeta de vaquillona (promedio, cantidad, pérdida), tabla paginada por animal con desglose por etapa, nominal y ajustado |
| Vista | `views/CostSimulatorView.tsx` | Entradas (días de Recría) y resultado de hembra y macho |

Cambios fuera del submódulo, mínimos:

- `client/src/api/calves.ts`: agregar `listCalfEvents(id)` para `GET /api/v1/calves/{id}/events` (el endpoint existe, falta el cliente).
- `client/src/modules/guachera/index.ts`: exportar `RECIBIDOR_LITERS` y `TOMAS_PER_DAY`, para no duplicar la regla de leche.
- `client/src/modules/recria/index.ts`: exportar la lectura de movimientos de corral (`listPenMoves`) y de cambios de dieta (`listDietChanges`).
- `client/src/hooks/useNavigation.ts` y `AdminDashboard.tsx`: entrada "Costos por animal", igual que 025.
- La tarjeta de costos de la 008 (`AdminProductionCosts.tsx`) pasa a calcular con el costo por animal de esta feature y los precios de 025 (D-12). Su cálculo anterior (`productionCosts.ts`) se borra: no conocía Recría y descartaba el período entero cuando un ternero había pasado a esa etapa.

### Base de datos

Ninguna.

## Archivos afectados

| Archivo | Acción |
|---|---|
| `client/src/modules/admin/costoAnimal/**` | Crear |
| `client/src/api/calves.ts` | Modificar (una función) |
| `client/src/modules/guachera/index.ts` | Modificar (exportar dos constantes) |
| `client/src/modules/recria/index.ts` | Modificar (exportar dos lecturas) |
| `client/src/hooks/useNavigation.ts`, `client/src/modules/admin/views/AdminDashboard.tsx` | Modificar (entrada de menú) |
| `client/src/modules/admin/components/AdminProductionCosts.tsx` | Modificar (leer precios de 025) |

## Tests

- `timeline.test.ts`: animal activo, muerto en cada etapa, egresado de Guachera sin entrar a Recría, egresado a `SERVICIO` y a `FEEDLOT`, fechas inconsistentes → incompleto.
- `dailyConsumption.test.ts`: litros por semana de hembra y de macho (÷ 12), recibidor, semana 9 de machos.
- `animalCost.test.ts`: cambio de precio a mitad de la estadía (AC-05), IPC faltante (AC-07), cambio de corral y de dieta a mitad de la estadía (AC-04).
- `heiferAverage.test.ts`: solo vivas a `SERVICIO`, ninguna llegada → sin división (AC-02, AC-03).
- `simulator.test.ts`: sin días de Recría no hay total de Recría (AC-06).
- Prueba de límites: `node --test src/modules/boundaries.test.ts` sigue verde.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Leer el destino del texto de la nota | P-05; mientras tanto, una sola función de lectura con prueba que falla si cambia la etiqueta |
| Muchas llamadas por animal (eventos + tratamientos) | Lotes de 8 y corte fijo, como la 008; si el padrón crece, un endpoint de resumen sería otra feature |
| Atrasos de leche sin historial | P-03; se usa la tabla estándar |
| Sin regla de salida de Recría | P-01 al cliente; el simulador pide los días a mano |

## Alternativas consideradas

- **Calcular en el servidor:** daría un solo endpoint, pero los precios viven en el navegador (025, D-07). Se revisa si 025 pasa al servidor.
- **Repartir la pérdida de las muertas entre las vivas:** descartado a pedido del usuario (D-04); se puede mostrar aparte (P-04).

## Orden de implementación

1. PR 1 (~350 líneas): dominio (`timeline`, `dailyConsumption`, `animalCost`, `heiferAverage`, `simulator`) con pruebas.
2. PR 2 (~300 líneas): `listCalfEvents`, cargador, hook y vista de costos por animal.
3. PR 3 (~200 líneas): simulador, entrada de menú y tarjeta de 008 leyendo precios de 025.
4. (Si se acepta P-05) PR chico del servidor con el destino del egreso.

## Estimación

Unos 3 a 4 días de un desarrollador, después de 025: 1,5 días de dominio con pruebas, 1 día de carga y vista por animal, medio día de simulador, y 1 día de verificación con datos de demo. Más medio día si se acepta P-05.

## Verificación

```bash
cd client
node --test src/modules/admin/costoAnimal/**/*.test.ts src/modules/boundaries.test.ts
pnpm build
pnpm dev   # rol ADMIN → Costos por animal; cambiar un precio en 025 y ver el recálculo
```
