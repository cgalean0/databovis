# Instrucciones para agentes

Este repositorio usa spec-driven development. Antes de escribir código:

1. Leer `spec/constitution/mission.md`.
2. Leer `spec/constitution/tech-stack.md`.
3. Leer `spec/constitution/roadmap.md`.
4. Leer el `spec.md`, `plan.md` y `tasks.md` de la feature activa.
5. Seguir `spec/WORKFLOW.md` (ramas, PRs, review) y las reglas de `spec/README.md`.

## Skills disponibles

Este proyecto tiene skills instaladas en `.opencode/skills`, Si no están instaladas, instalarlas:

- `impeccable`: úsala cuando la tarea requiera código de alta calidad, revisión de estilo, consistencia de patrones, manejo de errores, o cuando el usuario pida "código impecable", "revisá esto", "mejorá la calidad" o "dejalo production-ready".
- `react-vite-dashboard`: úsala cuando se construya o modifique un dashboard con React + Vite, se agreguen gráficos, tablas, filtros, KPIs, layout de panel, o se configure el proyecto base (vite, router, estructura de carpetas).
- `refactoring-ui`: úsala cuando se trabaje en jerarquía visual, espaciado, tipografía, color, sombras, bordes o se pida "que se vea mejor", "arreglá el layout", "mejorá el diseño" sin cambiar funcionalidad.
- `ui-ux-pro-max`: úsala cuando se diseñe una pantalla o flujo desde cero, se definan wireframes, componentes, estados (loading/empty/error), accesibilidad, o se pida "diseñá la UX/UI de…" o "cómo debería verse/fluir esto".
- `vercel-react-best-practices`: úsala cuando se escriba o revise código React/Next orientado a performance, server/client components, data fetching, caching, bundling, o se pida "optimizá", "aplicá best practices de React" o "deploy en Vercel".
- `webapp-testing`: úsala cuando se necesiten tests end-to-end, tests de componentes, pruebas de flujos (login, formularios, navegación), configuración de Playwright/Vitest/Cypress, o se pida "testeá esto", "agregá tests", "verificá que funcione".
- `web-design-guidelines`: úsala cuando se audite o defina accesibilidad (a11y), responsive, semántica HTML, contraste, foco, SEO básico, o se pida "revisá accesibilidad", "que sea responsive", "cumplí guidelines de diseño web".
### TypeScript
- `typescript-best-practices`: úsala cuando se escriba o revise código TS, se definan tipos/interfaces, genéricos, utility types, discriminated unions, narrowing, tsconfig, strict mode, o se pida "tipá esto bien", "evitá any", "mejorá los tipos", "resolvé este error de TS".

### Java / Spring Boot
- `java-best-practices`: úsala cuando se escriba o revise Java moderno (17/21), records, sealed classes, pattern matching, streams, Optional, inmutabilidad, concurrencia, Maven/Gradle, o se pida "mejorá este Java", "aplicá best practices", "modernizá esto".
- `spring-boot-best-practices`: úsala cuando se cree o modifique una API/ servicio Spring Boot, se definan controllers, services, repositories, DTOs, validación (Bean Validation), manejo global de errores (`@ControllerAdvice`), configuración por perfiles, Actuator, o se pida "armá un endpoint", "estructurá el proyecto Spring", "mejorá la arquitectura".
- `spring-data-jpa`: úsala cuando se definan entidades, repositorios, queries JPQL/nativas, paginación, transacciones, relaciones (OneToMany/ManyToOne), migraciones (Flyway/Liquibase), o se pida "modelá la BD", "optimizá esta query", "arreglá el N+1".
- `spring-testing`: úsala cuando se escriban tests de Spring (`@SpringBootTest`, `@WebMvcTest`, `@DataJpaTest`), MockMvc, Testcontainers, mocks con Mockito, o se pida "testeá el endpoint", "agregá integración".

### Seguridad
- `security-best-practices`: úsala cuando se implemente autenticación/autorización, manejo de sesiones/tokens, hashing de passwords, validación de input, CORS, CSRF, headers de seguridad, o se pida "asegurá esto", "revisá seguridad", "cómo autentico usuarios".
- `spring-security`: úsala cuando se configure Spring Security (JWT, OAuth2, OIDC, filtros, `SecurityFilterChain`, roles/authorities, method security), o se pida "protegé estos endpoints", "armá login con JWT", "configurá OAuth".
- `owasp-top10`: úsala cuando se audite código o se diseñe una feature y haya que chequear inyección, XSS, CSRF, SSRF, broken access control, criptografía débil, dependencias vulnerables, o se pida "auditoría de seguridad", "chequeá OWASP", "¿esto es seguro?".

**Regla:** antes de responder tareas de **frontend, UI/UX, React/Vite, TypeScript, Java/Spring Boot, testing o seguridad**, consulta la skill correspondiente antes de escribir código. Si la tarea toca varias áreas, leé las skills relevantes primero (ej. endpoint nuevo → `spring-boot-best-practices` + `spring-data-jpa` + `spring-security` + `spring-testing`; pantalla nueva → `ui-ux-pro-max` + `react-vite-dashboard` + `refactoring-ui`). Si el usuario nombra una skill explícitamente, usala sí o sí.

## No negociables

- No pushear directo a `master`: todo cambio de código entra por PR con una aprobación del otro.
- Un PR no supera ~400 líneas cambiadas; si las supera, se parte por unidad de trabajo.
- No importar paquetes `internal` de otra feature. Usar el contrato público.
- Flyway es dueño del esquema. No editar migraciones existentes; crear una nueva.
- No agregar dependencias nuevas sin justificarlo en el `plan.md`.
- No cambiar el alcance de una feature sin actualizar su `spec.md`.
- Si el código y el spec se contradicen, detenerse y preguntar. No inventar requisitos.
- Toda mutación clínica o de stock debe ser auditable e idempotente cuando corresponda.
- Actualizar `tasks.md` al completar cada tarea.

## Estado actual

El frontend es un prototipo con datos en memoria y login mock. El backend sólo implementa `inventory`. No asumir que las pantallas están conectadas a la API.

## Objetivo inmediato

Demo del 16/12/2026: alta y baja en Pre-parto, entrada y salida de Guachera. El backend corre con `SPRING_PROFILES_ACTIVE=dev,demo` (H2 en memoria, sin Flyway) y el frontend conserva el mock. Sin base de datos ni inventario. Ver `spec/constitution/roadmap.md`.
