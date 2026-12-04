# Feature 007 — Identidad y roles

| Campo | Valor |
|---|---|
| Estado | `backlog` |
| Depende de | 006 |
| Requisitos | Actores del sistema; RNF-02 (auditoría) |

Post-demo. No se implementa antes del demo; queda acá para no perder las decisiones. El `plan.md` y `tasks.md` se crean desde `_template` cuando arranque.

## Contexto

Hoy el login es un mock (`useAuth.ts` contra `seed.ts`, contraseña en texto plano). El backend usa HTTP Basic y el perfil `dev` permite todo. La feature 001 acepta `createdBy`/`performedBy` en el body sólo para el demo; esta feature lo reemplaza por el usuario autenticado.

## Decisiones

- **Sesión, no JWT:** cookie `HttpOnly` + CSRF. Web responsive, sin tokens en JavaScript, sin CORS con el proxy de Vite. Si después hace falta un cliente nativo, se agregan tokens sin romper la sesión.
- **Roles canónicos:** `PARTERO`, `PEON_GUACHERA`, `VETERINARIO`, `ENCARGADO_GENERAL` (reemplaza `ADMIN`). Migrar el tipo `Rol`, los usuarios seed y la redirección de login.
- **BCrypt:** `PasswordEncoder` de Spring Security. Nunca texto plano, ni en base ni en logs.
- **Tabla `users`:** email único, `password_hash`, `full_name`, `role`, `active`, timestamps. Migración Flyway con el número libre (`V2` queda para 008). Seed de desarrollo repeatable sólo en perfil `dev`.

## API

| Método | Ruta | Respuesta |
|---|---|---|
| `POST` | `/api/v1/auth/login` | Usuario + rol, cookie de sesión y CSRF |
| `GET` | `/api/v1/auth/me` | Usuario actual; `401` sin sesión |
| `POST` | `/api/v1/auth/logout` | `204` |

Errores: `401` credenciales inválidas (mensaje genérico), `400` request inválido.

## Pendiente al arrancar

- Aprobar sesión vs JWT y el mapeo `ADMIN` → `ENCARGADO_GENERAL`.
- Definir la vista inicial de `PEON_GUACHERA`.
- Criterios de aceptación, tests y tareas.

## Referencias

- Propuesta funcional: `spec/product/proposal.md` (actores y roles).
- Prototipo: `client/src/hooks/useAuth.ts`, `client/src/types/ternero.ts`.
- Backend: `server/src/main/java/com/databovis/gbovi/shared/config/SecurityConfig.java`.
