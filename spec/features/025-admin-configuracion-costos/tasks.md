# Tasks — Feature 025: configuración de costos

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [x] T01. Rubros: leche y sanidad sí; dieta de Recría sí; iniciador, inseminación y mano de obra no. Se cuentan las dosis dadas. Confirmado por el usuario el 21/12/2026.
- [x] T02. Sanidad: precio de referencia por medicamento investigado en internet, cruzado con las dosis dadas. IPC desde el primer nacimiento. Confirmado por el usuario el 21/12/2026.
- [x] T03a. P-02: se exponen los tratamientos del alta en Preparto (opción A, D-09). Confirmado por el usuario el 21/12/2026.
- [x] T03b. Precios viejos: se actualizan por IPC (D-10). Confirmado por el usuario el 21/12/2026.
- [x] T03. P-01: peso de referencia lineal 38,4 kg → 107 kg a los 80 días (D-11). Aprobado el 21/12/2026.
- [x] T04. Spec y plan aprobados por ambos desarrolladores (confirmado por el usuario el 21/12/2026). Estado: `en implementación`.

## 1. Investigación del precargado

- [ ] T05. Precio de presentación de cada medicamento relevado, con fuente y fecha, en "Fuentes del precargado" del plan.
  - Parcial (21/12): 10 de 14 con precio publicado; Meloxicam, Niketamida, ATB y sales de rehidratación sin precio (usan el promedio).
- [ ] T06. Precio genérico por kg de dieta de Recría, con fuente y fecha.
  - Parcial (21/12): referencia de may. 2024 actualizada por IPC a $357,87/kg MS, marcada como estimada. La duda MS o tal cual se resuelve con D-13 (T22): genérico en las dos bases, tal cual por defecto. Sigue faltando el costo real del cliente.
- [ ] T07. Serie del IPC del INDEC desde el mes del primer nacimiento registrado.
  - Parcial (21/12): serie oficial bajada de Datos Argentina hasta oct. 2026 (comando en el plan). Falta noviembre, que todavía no está en la API.
- [x] T08. Peso de referencia (D-11): 38,4 kg al nacer a 107 kg a los 80 días, lineal. Fuente en el plan.

## 2. Dominio y datos

- [x] T09. Pruebas de `rules.test.ts` y `drugPricing.test.ts` escritas antes del código. RED: `node --test` falló con ERR_MODULE_NOT_FOUND (21/12).
- [x] T10. `types.ts`, `rules.ts` y `drugPricing.ts` implementados. GREEN: 28 pruebas del dominio (21/12).
- [x] T10b. D-12 (precios hacia atrás con IPC, aprobada 21/12): `resolvePrice` en `rules.ts`, usada por `doseCost`. RED → GREEN con 6 pruebas nuevas (AC-13).
- [x] T11. `data/seed.ts` armado con los comandos del dominio, leche desde `costReferences.ts`, IPC oficial 2024-01 a 2026-10. `seed.test.ts`: 5 pruebas (valores ajustados del plan, alias únicos, enum `Drug` reconocido).

## 3. Persistencia

- [x] T12. `ports/CostSettingsRepository.ts` definido.
- [x] T13. Adaptador `localStorage` con 5 pruebas (seed, persistencia, fecha local, dato dañado respaldado, rechazo sin escritura). Total del submódulo: 44 pruebas en verde; cliente completo 300/301 (la que falla es MOV-01, previa, en `fixes-pendientes/019`); `vite build` correcto.

## 4. Frontend

- [x] T14. `useCostSettings` con el usuario actual como actor, raíz de composición `repository.ts` y `views/presenters.ts` (formato e historial, 6 pruebas).
- [x] T15. `CostSettingsView` con las pestañas Leche, Medicamentos, Dietas, Inflación e Historial. #31: Leche, Medicamentos en lectura e Historial. #32: edición de precio y alias de medicamentos; importes en formato argentino. PR 7: Dietas (precio propio o genérico; sin servidor muestra solo el genérico) e Inflación (carga o corrección de un mes, variación mensual).
- [x] T16. Entrada "Configuración de costos" en el menú de Administración (solo lo ve el ADMIN; el dominio rechaza cambios de otro rol). Probado en el navegador: cambio sin motivo rechazado junto al campo; con motivo queda vigente y en el historial; a 360 px sin desborde.
- [x] T17. `listDiets` y `Diet` exportados desde `modules/recria/index.ts`; `useCostSettings`, `costSettingsRepository`, `priceAt`, `resolvePrice`, `toTodayPesos`, `doseCost` y `valueDoses` desde `modules/admin/index.ts` para la 026.

## 5. Servidor (D-09)

- [x] T18. `CalfResponse` devuelve `birthTreatments: [{ drug, dose, time }]` en orden de aplicación (`BirthTreatmentResponse` + `CalfMapper`). Sin migración. Lo devuelven `GET /calves/{id}` y las transiciones; los listados siguen con `CalfSummary`, así que la 026 lee el detalle de cada ternero. 2 pruebas de integración nuevas (con tratamientos, releídos de la base; sin tratamientos, lista vacía); servidor 218/218. Tipo `BirthTreatment` en `client/src/api/calves.ts`.

## 6. Verificación

- [x] T19. Pruebas de Node en verde (cliente 312/313; la que falla es MOV-01, previa) y `vite build` correcto; TypeScript sin errores en los archivos de costos.
- [ ] T20. Recorrido manual a 360 px, tablet y escritorio (AC-01 a AC-11), con capturas en el PR. Escritorio y 360 px hechos sin servidor. 21/12: en celular las pestañas se encimaban y las tablas se cortaban; ahora debajo de `lg` cada fila es una tarjeta (el IPC sigue como tabla compacta) y la pantalla tiene título propio en celular. Recorrido sin desborde a 375, 768, 1024 y 1280 px. Faltan Dietas con dietas reales del servidor y las capturas.

## 6b. Base de las dietas (D-13)

- [x] T22. Genérico tal cual ($178,94/kg) además del de MS, base elegible (tal cual por defecto) con motivo e historial (`setDietBasis`), migración de los datos guardados (versión 1 → 2, sin perder lo cargado) y pestaña Dietas con las dos versiones (`DietBasisDialog`). RED: 8 pruebas fallando; GREEN: 64 del submódulo, cliente 319/320 (MOV-01, previa); `vite build` correcto. Probado en el navegador con datos de la versión 1: migración, cambio sin motivo rechazado, cambio con motivo en el historial, 360 px sin desborde.

## 6c. Sección Costos (pedido del usuario, 21/12/2026)

- [x] T23. Administración queda con Dashboard General, Pre-Parto y **Costos**. Costos tiene dos pestañas: "Costo de producción" (la tarjeta de la 008, que sale del Dashboard General) y "Precios" (esta configuración). Se sacan del menú Guachera (su exportación e importación sigue en el módulo Guachera), Feedlot y Tambo (eran avisos de "Próximamente"). El selector de período y los avisos de carga pasan a componentes compartidos (`PeriodSelector`, `AdminLoadStatus`).

## 7. Cierre

- [x] T21. Actualizar el roadmap y la 008 (sus constantes de leche pasan a ser el seed de esta feature). Evidencia: `costos/data/seed.ts` toma sus valores de `referencias`; la nota de la 008 y el roadmap lo dicen desde el #52, y la tarjeta de la 008 calcula con los precios de esta feature desde el #53 (D-12 de la 026).
