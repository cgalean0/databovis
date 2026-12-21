# Feature 020 — Módulos por área

| Campo | Valor |
|---|---|
| Estado | `propuesta` |
| Depende de | `feature/019-farmacia-central` (stock por área y pedidos a farmacia) |
| Bloquea | Backend de farmacia (posterior); login real (007) |
| Requisitos | Auditoría (RNF-02), responsive (RNF-01) |
| Rama sugerida | `feature/020-modulos-por-area` |

## Contexto

Hoy el sistema se organiza por **rol**, no por área:

- El cliente elige un rol mock (`PARTERO`, `VETERINARIO`, `ADMIN`, `ENCARGADO_FARMACIA`) en `client/src/types/ternero.ts` y `client/src/hooks/useAuth.ts`, y cada rol abre un dashboard.
- Un único veterinario atiende preparto y guachera desde el monolito `client/src/app/views/VetDashboard.tsx`.
- El estado compartido de terneros vive en `client/src/app/App.tsx` y llega por props.
- Solo `client/src/modules/farmacia` es hexagonal (domain, ports, adapters).
- El server está dividido por dominio técnico: `animals` (con `CalfStatus` `EN_PREPARTO → EN_GUACHERA → EGRESADO_TRANSICION | MUERTO`) e `inventory`.
- El server no tiene usuarios ni áreas: el actor llega como `createdBy`/`performedBy` en el body.
- La recría está declarada como "fuera del sistema" en `spec/product/proposal.md` y `spec/constitution/mission.md`.

Esta feature reorganiza el sistema en **áreas como módulos independientes**. Cada área tiene su personal, su veterinario a cargo, sus reglas de negocio y su stock, y se comunica con las demás manteniendo el flujo de trabajo. Además incorpora el área **Recría**.

## Pedido del usuario (verbatim)

> Hoy no contamos con areas puramente separadas como módulos, es decir, solo contamos con especialidades como partero, veterinario, administrador y farmacia.
> Como quiero un incluir una nueva area, lo más importante es poder separar estas areas en modulos propios donde cada una mantenga una logica interna con sus propias reglas de negocio y pueda interactuar con las demás areas.
> Es decir, Quiero tener las areas preparto, guachera, farmacia y administracion como módulos independientes. Donde el area de preparto tendrá su personal y veterinario a cargo, su lógica de negocio, su stock y demás.
> El area de guachera tendra su personal, veterinario a cargo y toda su lógica de negocio aparte.
> Tanto el area de administracion como farmacia no tendran a ningun veterinario a cargo ya que son areas donde se encarga otra persona de llevar a cabo las actividades.
>
> Entonces lo que propongo es modularizar estas areas a modulos individuales que se comunican entre sí, ya que el flujo de trabajo se debe seguir manteniendo. Por ejemplo que si un ternero es marcado como listo en preparto le aparezca listo para ingresar al panel del veterinario en guachera. O si tanto preparto como guachera hacen pedidos de manera independiente a la farmacia, la farmacia sepa de esos pedidos.
>
> Además se debe incluir una nueva area llamada recría, la cual también lleva su propia lógica de negocio y sus operarios y veterianario a cargo.

Decisiones del usuario (2026-12-20):

- Alcance: "Front + back".
- Ingreso a recría: "Guachera → Recría".
- Recría en esta versión: "Pesajes y ganancia, Sanidad, Bajas y egreso, Stock y pedidos".
- Personal: "Uno por área, vet puede varias".
- Identidad: "Usuarios en back, sin login".
- Farmacia en el server: "Para despues, tenerlo en cuenta cuando implementemos cada módulo del back".
- Áreas que piden a farmacia: "Las 3 + Tambo/Feedlot". **Reemplazado por la feature 021 (S5): cada vet pide solo para sus áreas a cargo.**

## Alcance

Incluye:

- **Catálogo de áreas** en el server: `PREPARTO`, `GUACHERA`, `RECRIA` (productivas, con veterinario a cargo), y `FARMACIA` y `ADMINISTRACION` (sin veterinario).
- **Usuarios en el server, sin login**: usuario, rol y asignación a áreas, expuestos por API. El selector mock pasa a elegir un **usuario** seed en vez de un rol.
- **Módulos por área en el server**: `preparto`, `guachera`, `recria`, con lógica y endpoints propios. Se comunican por puertos públicos y eventos de dominio, sin acceder a la parte interna del otro.
- **Módulos por área en el cliente**: `preparto`, `guachera`, `recria`, `farmacia`, `administracion`, cada uno con su entrada (dashboard), su estado y sus reglas. El shell solo resuelve el usuario y monta las áreas que le corresponden.
- **Handoffs entre áreas**:
  - preparto marca listo → aparece para ingresar en el panel del vet de guachera (se mantiene el flujo actual);
  - guachera egresa → aparece para ingresar en el panel del vet de recría;
  - cada área productiva pide a farmacia y farmacia ve todos los pedidos con su área.
- **Área Recría**: ingreso desde guachera, pesajes con ganancia diaria, sanidad (tratamientos y protocolos), bajas, egreso, stock propio y pedidos a farmacia.
- Vet a cargo de varias áreas: ve un selector con sus áreas y un panel por área.

No incluye:

- Login real, sesión ni permisos en el server (feature 007).
- Backend de farmacia: sigue en `localStorage`. Los contratos nuevos del server dejan previsto su lugar ("tenerlo en cuenta cuando implementemos cada módulo del back").
- Módulos propios para Tambo 1, Tambo 2 y Feedlot: siguen siendo destinos de pedido a farmacia.
- Etapas posteriores a la recría (servicio, vaquillonas, venta) más allá de registrar el destino del egreso.

## Modelo de áreas y personal

| Área | Tipo | Veterinario a cargo | Personal | Pide a farmacia |
|---|---|---|---|---|
| Preparto | productiva | sí (uno) | operarios (hoy `PARTERO`) | sí |
| Guachera | productiva | sí (uno) | operarios (`PEON_GUACHERA`) | sí |
| Recría | productiva | sí (uno) | operarios (`OPERARIO_RECRIA`) | sí |
| Farmacia | soporte | no | `ENCARGADO_FARMACIA` | — (recibe) |
| Administración | soporte | no | `ADMIN` | no |
| Tambo 1, Tambo 2, Feedlot | destino | — | — | sí (sin módulo) |

Reglas:

- **R-01** Cada operario pertenece a exactamente un área.
- **R-02** Un veterinario puede estar a cargo de una o varias áreas productivas. Cada área productiva tiene exactamente un veterinario a cargo.
- **R-03** Farmacia y Administración no tienen veterinario a cargo. Asignarles uno es un error de validación.
- **R-04** Un usuario solo ve los módulos de las áreas que tiene asignadas. El vet con varias áreas ve un selector de área.
- **R-05** Cada acción auditada registra el usuario y el área en la que se hizo.

## Comunicación entre áreas

- **R-06** Un módulo de área no importa la parte interna de otro: solo su puerto público (server: paquete raíz del módulo; cliente: `index.ts` del módulo).
- **R-07** Los handoffs se modelan como **eventos de dominio**. Ejemplos: `TerneroListoParaGuachera`, `TerneroListoParaRecria`, `PedidoAFarmaciaCreado`. El módulo receptor decide qué hace con ellos.
- **R-08** Preparto marca listo → el ternero aparece en "Listos para ingresar" del vet de Guachera. Se mantiene el comportamiento de 004.
- **R-09** Guachera egresa (8 semanas, regla de 005) → el ternero aparece en "Listos para ingresar" del vet de Recría.
- **R-10** Preparto, Guachera y Recría piden a farmacia de forma independiente. Farmacia ve todos los pedidos con su área de origen (regla R-10..R-15 de 019).

## Recría

- **R-11** Ingreso: el vet de Recría ingresa un ternero listo → estado `EN_RECRIA`. Un ternero ya ingresado devuelve `409`.
- **R-12** Pesajes: los cargan los operarios de Recría y el vet a cargo ("Operarios y vet"), auditando quién lo hizo. Se registran fecha y peso en kg (mayor a 0). La ganancia diaria se calcula entre pesajes consecutivos: `(peso actual − peso anterior) / días entre ambos`. El primer pesaje del área no muestra ganancia.
- **R-13** Sanidad: tratamientos y protocolos del vet a cargo, igual que en guachera, registrados con el área `RECRIA`.
- **R-14** Bajas: registrar muerte (fecha, causa) → estado `MUERTO`.
- **R-15** Egreso: registrar egreso con destino → estado terminal `EGRESADO_RECRIA`. Destinos: `SERVICIO` ("Servicio / vaquillona") y `FEEDLOT` ("Feedlot"). Otro valor se rechaza.
- **R-16** Stock y pedidos: Recría tiene stock propio y pide a farmacia con la misma mecánica de 019 (carrito, retiro, consumo manual, ajuste).

## Ciclo de vida del ternero (propuesto)

```
EN_PREPARTO --(listo + ingreso vet guachera)--> EN_GUACHERA --(egreso 8 sem + ingreso vet recría)--> EN_RECRIA --(egreso)--> EGRESADO_RECRIA
      \                                              \                                                  \
       +--> MUERTO                                    +--> MUERTO                                        +--> MUERTO
```

## Decisiones propuestas

### D-01 — Ternero como núcleo compartido, áreas como dueñas de su etapa

`animals` queda como núcleo de identidad y estado del ternero: SENASA, nacimiento, estado y eventos. Cada módulo de área es dueño de las reglas y los datos de su etapa (preparto: alta, listo; guachera: ingreso, tratamientos, egreso; recría: ingreso, pesajes, egreso) y cambia el estado solo a través del puerto de `animals`.

- Alternativa: cada área con su propia copia del ternero. Rechazada porque duplica identidad y complica la trazabilidad.

### D-02 — El egreso de guachera deja al ternero "listo para recría"

Refinado en E4 (2026-12-20) para no romper `/api/v1/calves/{id}/exit` (D-03): el egreso de guachera sigue dejando el estado `EGRESADO_TRANSICION`, que ahora significa "listo para recría", sin una marca extra. El ingreso del vet de recría lo pasa a `EN_RECRIA`. El flujo observable es el mismo que el del patrón de preparto.

- `EGRESADO_TRANSICION` deja de ser terminal. Los estados terminales son `MUERTO` y `EGRESADO_RECRIA`.
- Los terneros que ya están en ese estado se ofrecen para ingresar a recría. Son datos ficticios de demo (decisión del usuario, 2026-12-20).

### D-03 — Endpoints existentes compatibles durante la transición

Se mantienen `/api/v1/calves/...` (004/005) mientras el cliente migra. Se agregan rutas por área (`/api/v1/preparto/...`, `/api/v1/guachera/...`, `/api/v1/recria/...`) y las viejas se retiran en una entrega posterior. Así se evita romper el demo a mitad de camino.

### D-04 — Eventos in-process

En el server los eventos de dominio usan `ApplicationEventPublisher` de Spring (in-process, transaccional), sin broker. En el cliente, la comunicación entre módulos usa sus puertos públicos y el refresco de datos del server. Farmacia sigue con su repositorio local.

### D-05 — Usuarios sin login

Se crea la tabla `users` con email, nombre, rol y áreas asignadas, más un seed por perfil de demo. `GET /api/v1/users` alimenta el selector mock. Los endpoints siguen recibiendo `performedBy`; la validación de que el usuario pertenezca al área queda para 007, y se anota como deuda.

### D-06 — Roles

Se agregan los roles `PEON_GUACHERA` (ya propuesto en 007) y `OPERARIO_RECRIA`. `PARTERO` se mantiene como operario de preparto. `ADMIN` y `ENCARGADO_FARMACIA` no cambian. 007 renombra después `ADMIN → ENCARGADO_GENERAL`.

## Contrato de API de Recría (E4)

Mismo cuerpo de error `ApiError` que el resto. Base: `/api/v1/recria`.

| Método y ruta | Body | Respuesta |
|---|---|---|
| `GET /ready-to-admit` | — | `200` terneros `EGRESADO_TRANSICION`. |
| `POST /calves/{id}/admission` | `{performedBy}` | `200` ternero `EN_RECRIA`; `409` si ya ingresó o no está listo; `404` si no existe. |
| `GET /calves` | — | `200` terneros `EN_RECRIA` con `admittedAt`, `lastWeightKg`, `lastWeighedOn`, `dailyGainKg`. |
| `POST /calves/{id}/weighings` | `{weighedOn, weightKg, performedBy}` | `201` pesaje con `dailyGainKg`; `400` peso ≤ 0 ("El peso debe ser mayor a 0.") o fecha futura; `409` fecha no posterior al último pesaje o ternero fuera de recría; `403` si `performedBy` no es personal de Recría ("Solo el personal de Recría puede registrar pesajes."). |
| `GET /calves/{id}/weighings` | — | `200` pesajes ascendentes con `dailyGainKg`. |
| `POST /calves/{id}/death` | cuerpo de muerte de las otras áreas | `200` ternero `MUERTO`. |
| `POST /calves/{id}/exit` | `{destination: SERVICIO o FEEDLOT, performedBy}` | `200` ternero `EGRESADO_RECRIA`; `400` destino desconocido; `409` segundo egreso. |
| `GET /arrivals/count` | — | `200` cantidad de avisos `CalfLeftGuachera` recibidos desde el arranque. |

Ganancia diaria = (peso − peso anterior) / días entre pesajes, 2 decimales. AC-07: 80 kg y 95 kg diez días después → `1.5`. Hasta el login (007) la identidad es el campo `performedBy`: R-12 es una regla de negocio sobre el directorio de personal, no autenticación.

## Entregas (orden propuesto)

| # | Entrega | Lado | Estado |
|---|---|---|---|
| E1 | Áreas y usuarios: catálogo, `users` con asignaciones, `GET /api/v1/users`; el selector elige usuario | back + front | Hecha |
| E2 | Shell por área: módulos `preparto`, `guachera`, `farmacia`, `administracion` con entrada propia; se desarma `VetDashboard` y el estado global de `App.tsx`; selector de área del vet | front | Hecha |
| E3 | Server por áreas: paquetes `preparto` y `guachera` sobre el núcleo `animals`, eventos de handoff, rutas por área compatibles | back | Hecha |
| E4 | Recría back: `EN_RECRIA`, `EGRESADO_RECRIA`, ingreso, pesajes, bajas, egreso | back | Hecha |
| E5 | Recría front: módulo `recria` (listos para ingresar, animales, pesajes, bajas, egreso) | front | Hecha |
| E6 | Recría sanidad, stock y pedidos: tratamientos con área, `RECRIA` en farmacia | front (el back de sanidad y farmacia queda local) | Hecha |

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | El selector lista usuarios desde `GET /api/v1/users`. Al elegir el operario de preparto solo ve el módulo Preparto. | E2E |
| AC-02 | Un vet a cargo de Guachera y Recría ve un selector con esas dos áreas y un panel por cada una. No ve Preparto. | E2E |
| AC-03 | El encargado de farmacia y el admin no tienen áreas productivas ni veterinario asignado. Asignar un vet a Farmacia devuelve error de validación. | test server |
| AC-04 | Un ternero marcado listo en Preparto aparece en "Listos para ingresar" del vet de Guachera y, al ingresarlo, queda `EN_GUACHERA`. | test server + E2E |
| AC-05 | Egresar en Guachera un ternero con 8 semanas lo deja en "Listos para ingresar" del vet de Recría. Con menos de 8 semanas devuelve `409` (regla de 005). | test server + E2E |
| AC-06 | Ingresar a Recría pasa el ternero a `EN_RECRIA`. Reingresarlo devuelve `409`. | test server |
| AC-07 | Dos pesajes de 80 kg y 95 kg separados 10 días muestran una ganancia de 1,5 kg/día. El primer pesaje no muestra ganancia. Un peso ≤ 0 se rechaza. | test domain + server |
| AC-08 | Baja en Recría → `MUERTO`. Egreso con destino → `EGRESADO_RECRIA`. Ninguno de los dos admite transiciones posteriores. | test server |
| AC-09 | Pedidos de Preparto, Guachera y Recría hechos por separado aparecen en la bandeja de farmacia con su área. | E2E |
| AC-10 | Ningún módulo de área del cliente importa archivos internos de otro módulo (solo `index.ts`). | chequeo estático (script de imports) |
| AC-11 | Ninguna clase de `preparto`, `guachera` o `recria` en el server accede a `internal` de otro módulo. | test de arquitectura (ArchUnit o Spring Modulith `verify`) |
| AC-12 | Los endpoints `/api/v1/calves/...` de 004/005 siguen respondiendo igual hasta retirarlos. | tests existentes en verde |

## Restricciones no funcionales

- Auditoría (RNF-02): cada evento del ternero registra usuario y área.
- Responsive (RNF-01): los módulos nuevos se ven en desktop, tablet y mobile, como 017/019.
- Persistencia: los cambios de estado y las columnas nuevas van con migración. Los datos existentes son ficticios de demo.

## Preguntas abiertas

1. ~~Terneros existentes en `EGRESADO_TRANSICION`~~ Resuelta: "Esos son solo datos ficticios, ofrecelos para ingresar a recria".
2. ~~Destinos de egreso de Recría~~ Resuelta: "Servicio / vaquillona, Feedlot".
3. ~~Quién carga los pesajes~~ Resuelta: "Operarios y vet".

## Referencias

- `spec/features/004-traslado-y-alta-en-guachera/spec.md` — handoff preparto → guachera.
- `spec/features/005-egreso-de-guachera/spec.md` — egreso a las 8 semanas.
- `spec/features/007-identidad-y-roles/spec.md` — login y roles (posterior).
- `spec/features/019-farmacia-central/spec.md` — farmacia, stock por área y pedidos.
