# Plan — Feature 001: Modelo de ternero y transiciones

## Enfoque

Crear la feature `animals` con contrato público e internos aislados, siguiendo el patrón de `inventory`. La lógica de estados vive en un servicio con `Clock` inyectable. La persistencia es JPA sobre H2 en memoria (`demo`) o H2 de test; no hay migraciones. El frontend no se toca en esta feature.

## Cambios por capa

### Backend

```text
com.databovis.gbovi.animals/
├── AnimalsPort.java                  # contrato público: lectura por id
├── CalfStatus.java                   # enum público canónico
├── CalfSummary.java                  # DTO público mínimo
├── AnimalsPortAdapter.java
└── internal/
    ├── config/
    │   └── DemoDataSeeder.java       # @Profile("demo")
    ├── controller/
    │   └── CalfController.java
    ├── dtos/
    │   ├── CalfRequest.java
    │   ├── AdmissionRequest.java
    │   ├── DeathRequest.java
    │   ├── ExitRequest.java
    │   ├── CalfResponse.java
    │   ├── CalfEventResponse.java
    │   └── TreatmentRequest.java
    ├── enums/
    │   ├── BirthType.java
    │   ├── Drug.java
    │   ├── GeneralState.java
    │   ├── MucousColor.java
    │   └── SuctionReflex.java
    ├── exceptions/
    │   ├── CalfNotFoundException.java
    │   ├── DuplicateSenasaException.java
    │   ├── InvalidTransitionException.java
    │   ├── SenasaMismatchException.java
    │   ├── InvalidDateException.java
    │   └── AnimalsExceptionHandler.java
    ├── mappers/
    │   └── CalfMapper.java           # MapStruct
    ├── model/
    │   ├── Calf.java
    │   ├── CalfEvent.java
    │   ├── CalfEventType.java
    │   └── CalfTreatment.java
    ├── repository/
    │   └── CalfRepository.java       # Spring Data JPA
    └── service/
        ├── CalfService.java
        └── impl/CalfServiceImpl.java
```

Detalles:

- `CalfStatus` es público para otras features del backend; el frontend lo recibe como string en el JSON. `AnimalsPort` expone `CalfSummary(UUID id, String senasaId, CalfStatus status, LocalDateTime birthDateTime, LocalDateTime admittedAt)`; el controller usa el servicio interno.
- `Calf` es la raíz del agregado: `@OneToMany(cascade = ALL)` para `treatments` y `events`. `treatments` usa `orphanRemoval = true`; `events` no, porque la línea de tiempo es append-only: todas sus columnas son `updatable = false` y la colección sólo se modifica con `addEvent`. `createdAt` y `at` se asignan desde el `Clock` inyectado, no con JPA auditing, para que el borde de 56 días se testee con reloj fijo.
- `CalfMapper` con MapStruct. Los value objects son planos a propósito para que el mapeo sea directo y el formulario del prototipo se convierta 1:1.
- `Drug` es un enum cerrado con los cinco tratamientos del formulario (D-007); `dose` y `appliedAt` siguen siendo libres.
- El servicio valida y aplica las transiciones; el controller no decide estados.
- `Clock` en `shared/config/TimeConfig.java`, con `app.time-zone` y default `America/Argentina/Cordoba`.
- `senasaId` se normaliza (trim + mayúsculas) en el constructor compacto del record, antes de que actúe `@Pattern`.
- `AnimalsExceptionHandler` con `@Order(Ordered.HIGHEST_PRECEDENCE)` para ganarle al `Exception` catch-all de `inventory`. No maneja `Exception` genérica. Usa `shared/web/ApiError`.
- OpenAPI con `@Operation` por endpoint (springdoc ya está).

Configuración:

```yaml
# application-demo.yml
spring:
  datasource:
    url: jdbc:h2:mem:databovis;MODE=PostgreSQL;DB_CLOSE_DELAY=-1
    username: sa
    password: ""
  jpa:
    hibernate:
      ddl-auto: create-drop
    show-sql: false
  flyway:
    enabled: false

app:
  time-zone: America/Argentina/Cordoba
  demo:
    seed: true
```

Perfil de test (`server/src/test/resources/application.yml`) para que `./mvnw test` no dependa de PostgreSQL:

```yaml
spring:
  datasource:
    url: jdbc:h2:mem:testdb;MODE=PostgreSQL;DB_CLOSE_DELAY=-1
  jpa:
    hibernate:
      ddl-auto: create-drop
  flyway:
    enabled: false

app:
  demo:
    seed: false
```

Arranque del demo:

```bash
SPRING_PROFILES_ACTIVE=dev,demo ./mvnw spring-boot:run
```

`dev` mantiene la seguridad permisiva; `demo` aporta H2 y el seed.

### Frontend

Sin cambios. 002–005 conectan las pantallas.

### Base de datos

- Sin migraciones.
- Dependencia nueva en `server/pom.xml`:

```xml
<dependency>
    <groupId>com.h2database</groupId>
    <artifactId>h2</artifactId>
    <scope>runtime</scope>
</dependency>
```

## Archivos afectados

| Archivo | Acción |
|---|---|
| `server/pom.xml` | Agregar H2 runtime |
| `server/src/main/resources/application-demo.yml` | Crear |
| `server/src/test/resources/application.yml` | Crear (H2 para tests) |
| `server/.../shared/config/TimeConfig.java` | Crear |
| `server/.../shared/web/ApiError.java` | Crear |
| `server/.../animals/**` | Crear feature |
| `server/src/test/.../ArchitectureTest.java` | Extender regla a `animals` |
| `server/src/test/.../animals/**` | Crear tests |

## Tests

- `CalfServiceTest` con `Clock.fixed`:
  - sin marcar no listo aunque tenga 30 h; marcado listo aunque tenga 11 h (ver Feature A de 004).
  - 55 días no egresa; 56 días egresa.
  - terminal rechaza; muerte sin causa rechaza; SENASA que no coincide rechaza.
- `CalfControllerIntegrationTest` con MockMvc, perfil `dev` y el datasource H2 de test (seed apagado):
  - alta `201`, inválida `400`, duplicada `409`.
  - `ready-for-transfer` sólo con `readyByPartero`.
  - `admission` `200`/`422`; `death` `200`/`400`; `exit` `200`/`409`.
  - eventos en orden.
- `DemoDataSeederIntegrationTest`: con `@ActiveProfiles({"dev","demo"})` y `properties = "app.demo.seed=true"` carga un ternero por cada caso del recorrido.
- `DemoProfileIntegrationTest`: `@ActiveProfiles({"dev","demo"})` con `app.demo.seed=false` levanta el contexto sin PostgreSQL.
- `ArchitectureTest`: ninguna clase fuera de `animals` importa `animals.internal`.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| H2 se comporta distinto de PostgreSQL | El demo no usa SQL propio; Hibernate genera el esquema. Si aparece una diferencia, se documenta y no se toca el perfil `dev`. |
| Dos `@RestControllerAdvice` compiten | Precedencia explícita en el advice de `animals` y sin `Exception` genérica. |
| El seed pisa datos entre ensayos | H2 es en memoria: cada arranque es limpio. El seed corta si ya hay terneros. |
| `createdBy` viene del cliente y no es confiable | Aceptado y documentado sólo para el demo; una feature futura de identidad lo reemplazará por `IdentityPort`. |
| `./mvnw test` con H2 oculta incompatibilidades de Flyway | La validación de migraciones queda para 008; el demo no persiste. |
| Reloj del servidor distinto al del navegador | El backend calcula las ventanas; el frontend sólo muestra. Zona fija por configuración. |

## Alternativas consideradas

- **PostgreSQL + `ddl-auto=create-drop`:** evita H2, pero obliga a tener Docker corriendo en la presentación. Descartado por riesgo operativo.
- **Repositorio en `Map` sin JPA:** obliga a excluir autoconfiguración de DataSource/JPA y a aislar `inventory`, que hoy depende de JPA. Más frágil que H2 para el mismo resultado.
- **Un endpoint genérico `POST /transitions`:** menos rutas, pero pierde validaciones específicas por acción y hace el contrato menos legible. Descartado.
- **Modelar etapas de Guachera en el backend:** fuera del alcance del demo (movimientos internos, RF-10). Descartado.

## Orden de implementación

1. H2, perfiles `demo`/test y test de contexto.
2. Entidad, repositorio, DTOs y mapper.
3. Servicio, máquina de estados, `Clock`.
4. Controller, errores y OpenAPI.
5. Seed de demo, tests de servicio y de integración.
6. Regla ArchUnit y prueba manual con Swagger.

## Verificación

```bash
cd server
./mvnw test
SPRING_PROFILES_ACTIVE=dev,demo ./mvnw spring-boot:run
```

Recorrido manual con `curl`:

```bash
# 1. Alta
curl -X POST localhost:8080/api/v1/calves -H 'Content-Type: application/json' -d @alta.json

# 2. Listos para retirar
curl localhost:8080/api/v1/calves/ready-for-transfer

# 3. Alta en Guachera
curl -X POST localhost:8080/api/v1/calves/$ID/admission -H 'Content-Type: application/json' \
  -d '{"senasaId":"AR001A0001","admissionWeightKg":40.0,"performedBy":"veterinario@campo.com"}'

# 4. Egreso (debe fallar si no pasaron 56 días)
curl -X POST localhost:8080/api/v1/calves/$ID/exit -H 'Content-Type: application/json' \
  -d '{"performedBy":"veterinario@campo.com"}'

# 5. Baja
curl -X POST localhost:8080/api/v1/calves/$ID/death -H 'Content-Type: application/json' \
  -d '{"at":"2026-12-14T18:00:00","cause":"Neumonía","performedBy":"partero@campo.com"}'
```
