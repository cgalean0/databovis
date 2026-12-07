# Tasks — Feature 001: Modelo de ternero y transiciones

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [ ] Aprobar el contrato de esta feature con el otro desarrollador (estados, rutas, campos y D-004).
  - Hecho cuando: no quedan preguntas abiertas bloqueantes en `spec.md`.
- [x] Confirmar la zona horaria: `America/Argentina/Cordoba` (Río Cuarto, Córdoba).

## 1. Runtime sin base de datos

- [x] Agregar H2 runtime en `server/pom.xml`.
  - Hecho cuando: `./mvnw dependency:tree` muestra `com.h2database:h2`.
- [x] Crear `application-demo.yml` con H2, `create-drop` y Flyway apagado.
  - Hecho cuando: `SPRING_PROFILES_ACTIVE=dev,demo ./mvnw spring-boot:run` arranca sin PostgreSQL.
- [x] Crear `server/src/test/resources/application.yml` con H2.
  - Hecho cuando: `./mvnw test` pasa sin PostgreSQL corriendo.
- [x] Crear `TimeConfig` con el `Clock` de la aplicación.
  - Hecho cuando: el servicio usa `LocalDateTime.now(clock)` y los tests pueden fijarlo.

## 2. Dominio

- [x] Crear `Calf`, `CalfTreatment`, `CalfEvent` y `CalfEventType`.
  - Hecho cuando: Hibernate crea las tablas en el perfil `demo`.
- [x] Crear los enums `CalfStatus`, `BirthType`, `GeneralState`, `MucousColor` y `SuctionReflex`.
  - Hecho cuando: el estado terminal está encapsulado en `CalfStatus`.
- [x] Crear `CalfRepository`.
  - Hecho cuando: busca por SENASA y por estado.
- [x] Crear DTOs de request/response y `CalfMapper`.
  - Hecho cuando: la respuesta no expone la entidad.
- [x] Implementar `CalfService` con las cuatro transiciones.
  - Hecho cuando: una transición inválida lanza `InvalidTransitionException` y no modifica el ternero.
- [x] Validar SENASA único entre animales no terminales.
  - Hecho cuando: repetir un SENASA activo devuelve `409`; uno terminal no bloquea.
- [x] Calcular `readyForTransfer`, `readyForExit` y `ageHours` en el backend.
  - Hecho cuando: los bordes 23:59/24:00 y 55/56 días están cubiertos por tests.

## 3. API

- [x] Implementar `CalfController` con los ocho endpoints del contrato.
  - Hecho cuando: Swagger muestra todos y el recorrido manual responde.
- [x] Crear las excepciones y `AnimalsExceptionHandler`.
  - Hecho cuando: `400`, `404`, `409` y `422` usan `ApiError` y el advice tiene precedencia sobre `inventory`.
- [x] Documentar la API con `@Operation`.
  - Hecho cuando: `/swagger-ui.html` describe alta, consulta y transiciones.
- [x] Crear `AnimalsPort` y su adapter.
  - Hecho cuando: una clase externa puede leer un ternero sin importar `animals.internal`.

## 4. Datos de demo

- [x] Crear `DemoDataSeeder` con `@Profile("demo")` y corte si ya hay datos.
  - Hecho cuando: al arrancar hay terneros en cada caso del recorrido.
- [x] Cargar como mínimo: 2 `EN_PREPARTO` con < 24 h, 2 `EN_PREPARTO` con ≥ 24 h, 1 `MUERTO`, 2 `EN_GUACHERA`, 1 `EN_GUACHERA` con 57 días y 1 `EGRESADO_TRANSICION`.
  - Hecho cuando: el panel de Guachera y el de Pre-parto tienen datos al abrir.

## 5. Tests

- [x] Tests de servicio con reloj fijo para cada regla y cada transición inválida.
- [x] Tests de integración de los endpoints y del formato de error con perfil `dev` y H2 de test.
- [x] Test del seeder y del contexto `dev,demo` sin PostgreSQL.
- [x] Extender `ArchitectureTest` para `animals`.
  - Hecho cuando: `./mvnw test` verde.

## 6. Cierre

- [x] `./mvnw test` verde sin PostgreSQL.
- [x] Recorrido manual del demo con `curl` o Swagger (alta → listos → alta en Guachera → egreso → baja).
- [x] `spec/features/001-modelo-de-ternero-y-transiciones/spec.md` actualizado con las decisiones finales.
- [ ] `spec/constitution/roadmap.md` con 001 en `hecha` y 002/004 en `en implementación`.
- [ ] PR con resumen, evidencia y riesgos residuales.

## 7. Hallazgos de review

- [x] `detail` de `calf_event` mezcla dos cosas: etiqueta fija en `CREATED`, `ADMITTED` y `EXITED`, y causa de muerte en `DIED`. Se mantiene la columna como texto humano del evento y se documenta en D-010.
- [x] `treatments` tenía `orphanRemoval = true`, lo que permite borrar una fila clínica sacándola de la colección (contra RNF-02). Se alinea con `events`: sin `orphanRemoval`.
- [ ] `spec.md` dice que la respuesta del alta devuelve "campos del request + los que agrega el servidor", pero `CalfResponse` no devuelve `treatments`. Aclarar el contrato.
- [ ] `@Repository` sobre `CalfRepository` es redundante: Spring Data ya registra la interfaz.
- [ ] `BirthType` como enum de diez constantes frente a `String` + `@Pattern("A[0-9]")`. Se mantiene el enum para que el valor inválido sea irrepresentable, no sólo rechazado en el request. Queda anotado como alternativa considerada.
- [ ] `CalfRequest` anota `@Valid List<TreatmentRequest> treatments`; Jakarta Validation lo marca como deprecado (HV000271). Debe ser `List<@Valid TreatmentRequest>`.
