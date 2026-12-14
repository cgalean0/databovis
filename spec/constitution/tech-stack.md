# Stack y convenciones técnicas

**Decisión:** monolito modular Spring Boot + SPA React/Vite. PostgreSQL es la fuente de verdad, Flyway es dueño del esquema y Redis se usa como cache opcional. El backend se organiza por feature con contrato público y detalles internos aislados.

## Estado real del repositorio (2026-12)

Esta tabla es obligatoria: evita que un agente asuma que el prototipo visual ya está conectado al backend.

| Área | Estado | Evidencia |
|---|---|---|
| Backend `inventory` | Implementado como base | `server/src/main/java/com/databovis/gbovi/inventory/**`, `V1__baseline.sql` |
| Backend `animals` | No implementado; lo crea la feature 001 | No existe el paquete; es la base del demo |
| Backend `users`, `sanity` | No implementado | `users` en la feature 007; `sanity` post-demo |
| Frontend | Prototipo funcional con datos en memoria | `client/src/data/seed.ts`, `useAuth.ts`; no hay llamadas `fetch` |
| Integración API | Pendiente | No hay cliente HTTP, CORS ni proxy de Vite |
| Autenticación | Mock en frontend; HTTP Basic en backend | `useAuth.ts`, `shared/config/SecurityConfig.java` |
| Base de datos | Solo `products` y `stock_manager` | `V1__baseline.sql` |
| Tests | Context load + regla ArchUnit de inventario | `GboviApplicationTests`, `ArchitectureTest` |

## Stack

| Capa | Tecnología | Versión / nota |
|---|---|---|
| Backend | Java | 21 |
| Backend | Spring Boot | 4.2.0 |
| Backend | Spring Web MVC, Data JPA, Security, Validation | starters de Boot |
| Backend | PostgreSQL | 16 (`postgres:16-alpine`) |
| Backend | Flyway | dueño del esquema; `ddl-auto=validate` |
| Backend | Redis | 7 (`redis:7-alpine`); cache opcional, hoy `type: none` |
| Backend | MapStruct | 1.6.3 |
| Backend | Lombok | incluido |
| Backend | Springdoc OpenAPI | 3.2.1 |
| Backend | JUnit 5 + ArchUnit | ArchUnit 1.5.1 |
| Frontend | React / React DOM | 18.3.1 |
| Frontend | Vite | 6.3.5 |
| Frontend | Tailwind CSS | 4.1.12 |
| Frontend | Radix UI + componentes tipo shadcn | usados en `client/src/app/components/ui` |
| Frontend | Recharts, date-fns, sonner, lucide-react | soporte de UI |
| Frontend | TypeScript | vía Vite; no hay `typescript` ni `tsconfig.json` versionados |
| Infra local | Docker Compose | PostgreSQL 16 + backend + frontend (nginx), en `infra/` |

### Dependencias presentes pero no usadas

- `@mui/material` y `@mui/icons-material`: no hay imports en `client/src`. Es residuo de la exportación de Figma. No agregar MUI.
- `react-router` / `react-router-dom`: no se usa; la navegación es propia con `useNavigation`. No introducir un router sin spec.

## Arquitectura backend

- **Package-by-feature:** `com.databovis.gbovi.<feature>`.
- Cada feature expone un contrato público en su paquete raíz (por ejemplo `InventoryPort`, `DescuentoStockRequest`) y oculta la implementación en `internal/`.
- `internal/` contiene `controller`, `service`, `service/impl`, `repository`, `model`, `dtos`, `mappers`, `enums`, `exceptions`.
- Ninguna otra feature importa `internal`. Solo usa el contrato público. ArchUnit lo verifica.
- `shared/` es solo para configuración transversal: persistencia, Redis, Swagger y seguridad genérica.
- Los controllers viven en `internal/controller`. Validación con Jakarta Validation. Errores con `GlobalExceptionHandler` y un formato único.
- Mapeo con MapStruct. No exponer entidades JPA en la API.
- **Flyway es dueño del esquema.** `ddl-auto=validate`. Las migraciones existentes son inmutables.
- Redis no está activo por defecto (`spring.cache.type: none`). No asumir cache.
- La seguridad actual es de desarrollo: perfil `dev` permite todo; otros perfiles usan HTTP Basic. El rediseño de autenticación es una feature, no un atajo.

## Arquitectura frontend

- **Módulos por dominio:** `client/src/modules/preparto`, `guachera`, `admin`.
- **Compartido:** `client/src/components`, `hooks`, `types`, `utils`, `app/components/ui`.
- UI con Tailwind + Radix. No agregar MUI.
- Navegación con `useNavigation`. `react-router` está instalado pero no se usa.
- Estado actual: hooks locales y `SEED`. No hay capa de API.
- `client/src/types/ternero.ts` es el modelo del **prototipo**, no el modelo canónico. El modelo canónico se define en la feature 001 y el frontend se adapta en 002–005.
- TypeScript no está configurado con `tsconfig.json` ni dependencia `typescript`; Vite transpila. No asumir typecheck estricto en CI.
- Responsive y móvil primero (RNF-01).

## Contratos y datos

- API nueva versionada: `/api/v1/...`. `inventory` sigue en `/api/products` (deuda; se unifica cuando se toque inventario).
- Fechas en ISO-8601. Zona del backend: `America/Argentina/Cordoba`, configurada con `app.time-zone`. El demo envía `ISO_LOCAL_DATE_TIME` sin offset.
- Identificador de ternero: `senasaId` normalizado, validado con la expresión regular de la propuesta. `caravana` es un dato opcional y no identifica.
- Enums canónicos de estados: `EN_PREPARTO`, `EN_GUACHERA`, `EGRESADO_TRANSICION`, `MUERTO` (feature 001). Roles: feature 007. No copiar los valores del prototipo sin reconciliar.

## Perfiles de ejecución

| Perfil | Base de datos | Flyway | Seguridad | Uso |
|---|---|---|---|---|
| `dev` | PostgreSQL (`infra/` docker compose) | sí | permite todo, CSRF off | Desarrollo actual |
| `dev,demo` | H2 en memoria, `create-drop` | no | igual a `dev` | Demo 16/12 sin infraestructura |
| producción | PostgreSQL | sí | HTTP Basic (provisional) | — |

El perfil `demo` no reemplaza a `dev`: se activan juntos (`SPRING_PROFILES_ACTIVE=dev,demo`). No usar `demo` contra una base real.

## Comandos

```bash
# Backend
cd server
./mvnw test
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Demo sin base de datos
SPRING_PROFILES_ACTIVE=dev,demo ./mvnw spring-boot:run

# Frontend
cd client
pnpm install
pnpm dev
pnpm build

# Stack completo (PostgreSQL + backend + frontend), desde la raíz del repo
cp infra/.env.example infra/.env
docker compose -f infra/docker-compose.yml up --build
```

## Convenciones de código

- El código existente mezcla inglés y español (`Product`, `DescuentoStockRequest`). No renombrar por estilo. Los nuevos contratos de API y clases de dominio usan inglés; los textos de UI y la documentación van en español. Si una feature necesita una excepción, se registra en su `plan.md`.
- Commits convencionales, sin atribución de IA.
- No mezclar refactors masivos con features.
- Si una decisión cambia la arquitectura, registrarla en el `plan.md` de la feature y actualizar este archivo.
