# Databovis organizado por áreas

> Feature 020, rama `feature/020-modulos-por-area`. Este documento explica qué cambió, por qué y qué hace cada parte. Cubre las entregas E1 a E3. Las entregas E4 a E6 (Recría) se describen al final como trabajo pendiente.
>
> Spec formal: `spec/features/020-modulos-por-area/spec.md`. Bitácora: `odd/tasks/modulos-por-area.md`.

## 1. El problema

Antes de este cambio el sistema estaba organizado **por rol**, no por área.

- **Cliente:** se elegía un rol (`PARTERO`, `VETERINARIO`, `ADMIN`, `ENCARGADO_FARMACIA`) y cada rol abría un tablero. Un único `VetDashboard` de más de 600 líneas mezclaba preparto y guachera. Todo el estado de los terneros vivía en `App.tsx` y bajaba por props a todas las pantallas.
- **Server:** estaba organizado por tema técnico (`animals`, `inventory`). No existían ni el concepto de área ni los usuarios.

Esto trae tres consecuencias:

1. **Sumar un área nueva (Recría) obligaba a tocar todo.** El tablero del vet, `App.tsx` y los estados del ternero quedaban afectados, con alto riesgo de romper lo que ya funcionaba.
2. **No había forma de decir quién trabaja en qué área.** Tampoco qué veterinario está a cargo de cada una.
3. **Las reglas de cada etapa estaban mezcladas.** Un cambio en guachera podía afectar a preparto sin que nadie lo notara.

## 2. La idea: áreas como módulos

Cada área es un **módulo independiente** con su personal, su veterinario a cargo, sus reglas y su estado. Las áreas **no se tocan por dentro**: se comunican por contratos públicos, que son el `index.ts` en el cliente y el paquete raíz y los eventos en el server.

```mermaid
flowchart LR
    subgraph Productivas["Áreas productivas (con vet a cargo)"]
        P[Preparto]
        G[Guachera]
        R[Recría<br/><i>E4-E6</i>]
    end
    subgraph Soporte["Áreas de soporte (sin vet)"]
        F[Farmacia]
        A[Administración]
    end
    P -- "ternero listo" --> G
    G -- "egreso a las 8 semanas" --> R
    P -- "pedidos" --> F
    G -- "pedidos" --> F
    R -- "pedidos" --> F
    A -. "lee indicadores" .-> P
    A -. "lee indicadores" .-> G
```

| Área | Tipo | Vet a cargo | Personal | Pide a farmacia |
|---|---|---|---|---|
| Preparto | productiva | uno | `PARTERO` | sí |
| Guachera | productiva | uno | `PEON_GUACHERA` | sí |
| Recría | productiva | uno | `OPERARIO_RECRIA` | sí |
| Farmacia | soporte | no | `ENCARGADO_FARMACIA` | recibe los pedidos |
| Administración | soporte | no | `ADMIN` | no |
| Tambo 1, Tambo 2, Feedlot | destino | — | — | sí (sin módulo propio) |

Reglas del personal (validadas en el server):

- **R-01:** un operario pertenece a **una sola** área, la de su rol.
- **R-02:** un veterinario puede estar a cargo de **una o varias** áreas productivas, pero cada área productiva tiene **un solo** vet a cargo.
- **R-03:** Farmacia y Administración **no** tienen veterinario.
- **R-04:** cada usuario ve solo los módulos de sus áreas.

## 3. Vista general de la arquitectura

```mermaid
flowchart TB
    subgraph Cliente["Cliente (React + Vite)"]
        Shell["App.tsx<br/>shell fino"]
        US["modules/usuarios<br/>directorio + usuario activo"]
        VS["VetShell + AreaSelector"]
        MP["modules/preparto"]
        MG["modules/guachera"]
        MF["modules/farmacia<br/>(localStorage)"]
        MA["modules/admin"]
        Shell --> US
        Shell --> VS
        Shell --> MP
        Shell --> MF
        Shell --> MA
        VS --> MP
        VS --> MG
    end
    subgraph Server["Server (Spring Boot)"]
        UC["users<br/>/api/v1/users, /areas"]
        PC["preparto<br/>/api/v1/preparto/..."]
        GC["guachera<br/>/api/v1/guachera/..."]
        AN["animals (núcleo)<br/>AnimalsPort"]
        OLD["/api/v1/calves<br/>(compatibilidad)"]
        PC --> AN
        GC --> AN
        OLD --> AN
        PC -- "evento CalfReadyForGuachera" --> GC
    end
    US -- "GET /api/v1/users" --> UC
    MP -- "HTTP" --> PC
    MG -- "HTTP" --> GC
```

## 4. Entrega E1: usuarios y áreas

### 4.1 Server: módulo `users`

Paquete `com.databovis.gbovi.users`.

| Parte | Qué hace |
|---|---|
| `Area` (público) | El catálogo de áreas: `PREPARTO`, `GUACHERA`, `RECRIA`, `FARMACIA`, `ADMINISTRACION`. Cada una sabe su nombre visible (`label()`) y si es productiva (`productive()`). |
| `Role` (público) | Los roles. Todos menos `VETERINARIO` tienen un **área fija** (`homeArea()`): por ejemplo, `PEON_GUACHERA` corresponde a Guachera. |
| `UserSummary` (público) | Lectura de un usuario: email, nombre, rol y áreas. |
| `UsersPort` (público) | Contrato para otros módulos: `find(email)` y `vetInChargeOf(area)`. |
| `internal/model/StaffMember` | Entidad JPA. Usa las tablas `app_user` y `app_user_area` (una fila por área asignada). No guarda contraseña porque el login es la feature 007. |
| `internal/service/UserDirectory` | Aplica las reglas R-01 a R-03 al registrar. Si algo no cumple, lanza `InvalidAssignmentException` con mensajes como "El área Farmacia no tiene veterinario a cargo." o "El área Guachera ya tiene veterinario a cargo: veterinario@campo.com." |
| `internal/controller/UserController` | `GET /api/v1/users` (directorio) y `GET /api/v1/areas` (catálogo con el vet a cargo de cada área). |
| `internal/config/StaffSeeder` | Si la tabla está vacía, carga los 7 usuarios de demo **pasando por `UserDirectory`**, así el seed también respeta las reglas. Corre en todos los perfiles, porque sin login el selector necesita usuarios. |
| `V5__users_and_areas.sql` | Migración Flyway con las dos tablas. |

Usuarios de demo:

| Usuario | Rol | Áreas |
|---|---|---|
| Ramón Sosa | Partero | Preparto |
| Julio Ferreyra | Peón de guachera | Guachera |
| Pedro Gómez | Operario de recría | Recría |
| Dr. Marcos Villalba | Veterinario | Preparto, Guachera |
| Dra. Ana Quiroga | Veterinario | Recría |
| Santiago Peralta | Administrador | Administración |
| Laura Benítez | Farmacia | Farmacia |

### 4.2 Cliente: módulo `usuarios` y selector

| Parte | Qué hace |
|---|---|
| `modules/usuarios/adapters/staffDirectory.ts` (`loadStaff`) | Pide `GET /api/v1/users`. Si el server no responde, usa una **copia local** (`data/seed.ts`) para que la demo de farmacia siga andando sin server, y lo avisa en el selector ("Sin servidor: usuarios locales"). |
| `modules/usuarios/hooks/useStaff.ts` | Un store externo chiquito (`useSyncExternalStore`) que guarda el directorio y el usuario activo. El selector, que está dentro de cada layout, lo lee sin pasar props por todos lados. |
| `modules/usuarios/domain/rules.ts` | `homeViewFor(user)` decide a qué módulo entra cada usuario. `vetAreasOf(user)` devuelve las áreas del vet que ya tienen panel. `staffLabel(user)` arma el texto del selector, por ejemplo "Dr. Marcos Villalba — Veterinario · Preparto, Guachera". |
| `app/components/RoleSwitcher.tsx` | Ahora es un **selector de usuario** (un `<select>`). Antes era una fila de botones por rol. |
| `hooks/useAuth.ts` | Expone `currentUser`, `view` y `switchUser(email)`. |
| `app/views/PendingAreaView.tsx` | El aviso "Módulo de X en preparación", para usuarios cuya área todavía no tiene módulo: el peón de guachera (el operario y el vet de recría ya tienen módulo desde E5). |

```mermaid
flowchart TD
    U[Usuario elegido en el selector] --> R{rol}
    R -- PARTERO --> PP[Entrada de operario de Preparto]
    R -- ADMIN --> AD[Administración]
    R -- ENCARGADO_FARMACIA --> FA[Farmacia]
    R -- VETERINARIO --> V{"vetAreasOf(user)"}
    V -- "una o más con panel" --> VS[VetShell]
    V -- "ninguna" --> PE[Módulo en preparación]
    R -- OPERARIO_RECRIA --> RO[Entrada de operario de Recría]
    R -- PEON_GUACHERA --> PE
```

## 5. Entrega E2: el cliente por áreas

### 5.1 Qué se desarmó

- **`VetDashboard.tsx` se eliminó.** Lo que hacía se repartió entre los paneles de cada área.
- **`App.tsx` pasó de ~490 líneas a ~50.** Ahora solo resuelve el usuario y la vista, y monta la entrada del área. No guarda terneros.
- **Cada área es dueña de su lista de terneros.** No hay una lista compartida en memoria.

### 5.2 Qué hace cada módulo

| Módulo | API pública (`index.ts`) | Qué hace |
|---|---|---|
| `modules/preparto` | `PrePartoOperatorEntry`, `PrePartoVetPanel`, `usePrePartoArea` | **Operario:** alta de terneros, marcar LISTO, registrar muerte. **Vet:** ingresos y detalle de los terneros en preparto. Carga los terneros `EN_PREPARTO`, y también los `EN_GUACHERA` como solo lectura para que el partero vea que su ternero ya fue ingresado. |
| `modules/guachera` | `GuacheraVetPanel`, `useGuacheraArea` | Panel del vet de guachera: vista general por zonas (con el pedido de leche al final), "Listos para trasladar" (cola de traslado), corrales con "Aplicar evento", animales, clínica (con los tratamientos de hoy), historial, exportar y farmacia. En celular y tablet se navega solo con el menú inferior. Carga los terneros `EN_GUACHERA`. |
| `modules/admin` | `AdminEntry` | Tablero de administración. Lee los datos de preparto y guachera **a través de sus API públicas** (`usePrePartoArea`, `useGuacheraArea`). |
| `modules/farmacia` | `FarmaciaDashboard`, `VetPharmacyOrders` | Sin cambios de dominio. `VetPharmacyOrders` recibe `defaultArea`, así que, dentro del panel de cada área, el pedido arranca con esa área elegida. Tambo 1, Tambo 2 y Feedlot siguen disponibles como destinos. **Reemplazado por la feature 021 (sección 12): cada vet pide solo para su área a cargo.** |

### 5.3 El vet con varias áreas

`app/views/VetShell.tsx` arma el panel del vet:

- **Una sola área:** muestra directamente su panel.
- **Varias áreas:** muestra `AreaSelector`, un grupo de botones con `aria-pressed` que se maneja con teclado, y debajo el panel del área elegida.
- **Navegación:** `VetLayout` es el layout común, con barra lateral en desktop, barra inferior en mobile y hoja "Más".

```mermaid
sequenceDiagram
    actor Vet as Dr. Villalba
    participant Shell as VetShell
    participant Sel as AreaSelector
    participant PP as PrePartoVetPanel
    participant GP as GuacheraVetPanel
    Vet->>Shell: entra (áreas: Preparto, Guachera)
    Shell->>Sel: muestra [Preparto | Guachera]
    Shell->>PP: monta el panel de Preparto
    Vet->>Sel: elige Guachera
    Sel->>Shell: área = GUACHERA
    Shell->>GP: monta el panel de Guachera (cola de traslado, animales, farmacia…)
```

### 5.4 Límites entre módulos (test de arquitectura del cliente)

`client/src/modules/boundaries.test.ts` recorre todos los archivos de `client/src`. **Falla si alguien importa un archivo interno de otro módulo** en vez de su `index.ts`. Cuando se escribió encontró 7 violaciones, y se resolvieron así:

- `useClinicalLocalStore` pasó a `hooks/`, porque lo usan guachera y clínica.
- `DeathFormModal` pasó a `app/components/`, porque es compartido.
- El shell importa solo desde los `index.ts` de cada módulo.

### 5.5 Skills de frontend aplicadas

- **Buenas prácticas de React (Vercel):**
  - sin componentes definidos dentro de otros;
  - estado derivado en el render;
  - `setState` funcional;
  - condicionales con ternario.
- **Auditoría `web-design-guidelines`** sobre `VetLayout`, `AreaSelector` y los paneles nuevos:
  - foco visible (`focus-visible`);
  - `touch-manipulation`;
  - `overscroll-contain` en la hoja;
  - `role=dialog` y `aria-label` donde faltaban;
  - íconos decorativos con `aria-hidden`;
  - títulos con `text-balance`.

## 6. Entrega E3: el server por áreas

### 6.1 Núcleo del ternero y módulos de área

El ternero es **uno solo** en todo el sistema (decisión D-01). `animals` es el núcleo: guarda la identidad, el estado, los eventos y las reglas de transición. Los módulos de área implementan **sus casos de uso** y piden los cambios al núcleo **solo a través de `AnimalsPort`**.

```mermaid
classDiagram
    class AnimalsPort {
        <<interface>>
        findById(id)
        register(request)
        list(status, q)
        readyForTransfer()
        markReady(id, request)
        admit(id, request)
        die(id, request)
        exit(id, request)
    }
    class PrepartoService
    class GuacheraService
    class CalfController {
        compatibilidad_api_v1_calves()
    }
    class CalfService {
        reglasDeTransicion()
    }
    PrepartoService --> AnimalsPort
    GuacheraService --> AnimalsPort
    AnimalsPort <|.. AnimalsPortAdapter
    AnimalsPortAdapter --> CalfService
    CalfController --> CalfService
```

| Paquete | Parte | Qué hace |
|---|---|---|
| `animals` | `AnimalsPort` + `AnimalsPortAdapter` | El contrato público del núcleo. El adapter delega en `CalfService`, que mantiene todas las reglas (por ejemplo, las 8 semanas para el egreso). |
| `animals.dtos`, `animals.enums` | DTOs y enums | Se sacaron de `internal` para que las áreas respondan **el mismo JSON** sin violar los límites. El formato no cambió. |
| `preparto` | `CalfReadyForGuachera` (público) | Evento: "este ternero quedó listo para guachera" (`calfId`, `senasaId`, `performedBy`, `at`). |
| `preparto.internal` | `PrepartoController`, `PrepartoService` | Alta, listado, marcar listo y muerte en preparto. Después de marcar listo, publica el evento. |
| `guachera` | `CalfLeftGuachera` (público) | Evento: "este ternero egresó de guachera". Lo va a escuchar Recría en E4. |
| `guachera.internal` | `GuacheraController`, `GuacheraService` | Listos para ingresar, ingreso, listado, egreso y muerte en guachera. Después del egreso, publica `CalfLeftGuachera`. |
| `guachera.internal` | `ArrivalsLog` | Escucha `CalfReadyForGuachera`, lo registra en el log y lleva un contador (`GET /api/v1/guachera/arrivals/count`). Es el primer consumidor real del evento. |
| `animals.internal.exceptions` | `AnimalsExceptionHandler` | Ahora cubre también los paquetes `preparto` y `guachera`, así las rutas de área devuelven el mismo `ApiError` (404, 409, 422, 400). |

### 6.2 Rutas

| Área | Método y ruta | Qué hace |
|---|---|---|
| Preparto | `POST /api/v1/preparto/calves` | Alta de ternero (201). |
| Preparto | `GET /api/v1/preparto/calves` | Terneros `EN_PREPARTO`. |
| Preparto | `POST /api/v1/preparto/calves/{id}/ready` | Marcar listo y publicar `CalfReadyForGuachera`. |
| Preparto | `POST /api/v1/preparto/calves/{id}/death` | Registrar muerte en preparto. |
| Guachera | `GET /api/v1/guachera/ready-to-admit` | Terneros listos para ingresar. |
| Guachera | `POST /api/v1/guachera/calves/{id}/admission` | Ingreso: el ternero pasa a `EN_GUACHERA`. |
| Guachera | `GET /api/v1/guachera/calves` | Terneros `EN_GUACHERA`. |
| Guachera | `POST /api/v1/guachera/calves/{id}/exit` | Egreso (8 semanas) y publicar `CalfLeftGuachera`. |
| Guachera | `POST /api/v1/guachera/calves/{id}/death` | Registrar muerte en guachera. |
| Guachera | `GET /api/v1/guachera/arrivals/count` | Cuántos avisos de "listo" recibió guachera desde que arrancó el server. |
| Compatibilidad | `/api/v1/calves/...` | **Sin cambios** (decisión D-03). Se retiran cuando todo el cliente use las rutas de área. |

El cliente (`client/src/api/calves.ts`) ya usa las rutas de área para: alta, marcar listo, listos para ingresar, ingreso y egreso. Sigue en `/calves` para el listado general, que se usa con varios estados, y para la muerte, porque la pantalla que la registra no siempre sabe el área.

### 6.3 El traspaso Preparto → Guachera, de punta a punta

```mermaid
sequenceDiagram
    actor Partero
    participant UIP as Cliente · Preparto
    participant PC as PrepartoController
    participant PS as PrepartoService
    participant AN as AnimalsPort (núcleo)
    participant EV as ApplicationEventPublisher
    participant AL as Guachera · ArrivalsLog
    actor Vet as Vet de Guachera
    participant UIG as Cliente · Guachera
    participant GC as GuacheraController

    Partero->>UIP: "Marcar LISTO"
    UIP->>PC: POST /preparto/calves/{id}/ready
    PC->>PS: markReady
    PS->>AN: markReady (readyByPartero = true)
    PS->>EV: publish CalfReadyForGuachera
    EV-->>AL: onReady (log + contador)
    Vet->>UIG: abre "Listos para trasladar"
    UIG->>GC: GET /guachera/ready-to-admit
    GC-->>UIG: [ternero]
    Vet->>UIG: "Ingresar"
    UIG->>GC: POST /guachera/calves/{id}/admission
    GC->>AN: admit → EN_GUACHERA
```

### 6.4 Límites en el server (ArchUnit)

`ArchitectureTest` impide que estos límites se rompan sin que nadie lo note:

- Nadie fuera de `animals`, `inventory`, `users`, `preparto`, `guachera` o `recria` puede usar el `internal` de esos módulos.
- `preparto` **no depende** de `guachera`.
- `guachera` solo puede usar lo **público** de `preparto`, es decir, el evento.

### 6.5 Ciclo de vida del ternero

```mermaid
stateDiagram-v2
    [*] --> EN_PREPARTO: alta (partero)
    EN_PREPARTO --> EN_PREPARTO: marcar listo (readyByPartero)
    EN_PREPARTO --> EN_GUACHERA: ingreso (vet de guachera)
    EN_GUACHERA --> EGRESADO_TRANSICION: egreso a las 8 semanas (listo para recría)
    EN_PREPARTO --> MUERTO
    EN_GUACHERA --> MUERTO
    EGRESADO_TRANSICION --> EN_RECRIA: ingreso (listo para recría) · E4
    EN_RECRIA --> EGRESADO_RECRIA: egreso (Servicio / Feedlot) · E4
    EN_RECRIA --> MUERTO: baja · E4
    MUERTO --> [*]
    EGRESADO_RECRIA --> [*]
```

Desde E4 el egreso de guachera sigue dejando el ternero en `EGRESADO_TRANSICION`, y ese estado significa "listo para recría" (sin una marca extra): el ingreso de recría lo pasa a `EN_RECRIA`. Así `/api/v1/calves/{id}/exit` no cambia (D-03). Los terneros que ya estaban en `EGRESADO_TRANSICION` son datos ficticios y también se ofrecen para ingresar. Los estados terminales son `MUERTO` y `EGRESADO_RECRIA`.


## 7. Entrega E4: Recría en el server

### 7.1 Qué se agregó

| Pieza | Qué hace |
|---|---|
| `animals` (núcleo) | Suma los estados `EN_RECRIA` y `EGRESADO_RECRIA` y las transiciones: ingresar a recría (solo desde `EGRESADO_TRANSICION`), egresar de recría (solo desde `EN_RECRIA`) y morir desde `EN_RECRIA`. Registra cada una como evento con el autor (`RECRIA_ADMITTED`, `RECRIA_EXITED`). `MUERTO` y `EGRESADO_RECRIA` no admiten más transiciones. |
| `AnimalsPort` | Dos métodos nuevos: `admitToRecria` y `exitRecria`. Devuelven los mismos DTO públicos de siempre. |
| `recria` (público) | `ExitDestination` (`SERVICIO`, `FEEDLOT`) y el evento `CalfLeftRecria`. |
| `recria.internal` | Controlador, servicio y los datos propios de la etapa: la **estadía** (`recria_stay`: ingreso, egreso, destino y autores) y los **pesajes** (`recria_weighing`). También el cálculo de ganancia diaria (`DailyGain`), el listener de `CalfLeftGuachera` y el cargador de datos demo. |
| Migración `V6__recria.sql` | Crea las dos tablas. Los estados y tipos de evento nuevos entran en las columnas `VARCHAR` que ya existían, por eso no toca `calf`. |

Recría guarda sus datos (D-01) y cambia el estado del ternero solo a través del puerto de `animals`.

### 7.2 Rutas

| Método y ruta | Qué hace |
|---|---|
| `GET /api/v1/recria/ready-to-admit` | Terneros `EGRESADO_TRANSICION`: los que salieron de guachera y esperan ingresar. |
| `POST /api/v1/recria/calves/{id}/admission` | Body `{performedBy}`. Pasa a `EN_RECRIA`. Un segundo ingreso o un ternero en otro estado devuelve `409`. |
| `GET /api/v1/recria/calves` | Terneros `EN_RECRIA` con `admittedAt`, `lastWeightKg`, `lastWeighedOn` y `dailyGainKg` (del último par de pesajes; `null` con menos de dos). |
| `POST /api/v1/recria/calves/{id}/weighings` | Body `{weighedOn, weightKg, performedBy}`. `201` con el pesaje y su ganancia diaria contra el anterior. |
| `GET /api/v1/recria/calves/{id}/weighings` | Pesajes en orden ascendente, cada uno con su ganancia. |
| `POST /api/v1/recria/calves/{id}/death` | Mismo body de muerte que las otras áreas. Pasa a `MUERTO` y cierra la estadía en recría (sin destino). |
| `POST /api/v1/recria/calves/{id}/exit` | Body `{destination: SERVICIO o FEEDLOT, performedBy}`. Pasa a `EGRESADO_RECRIA` y publica `CalfLeftRecria`. Un destino desconocido devuelve `400`; un segundo egreso, `409`. |
| `GET /api/v1/recria/arrivals/count` | Cuántos avisos de egreso de guachera recibió recría desde que arrancó el server. |

Los errores usan el mismo cuerpo `ApiError` que el resto.

### 7.3 Reglas de pesajes y ganancia diaria

| Regla | Respuesta |
|---|---|
| El peso debe ser mayor a 0 | `400` "El peso debe ser mayor a 0." |
| La fecha no puede ser futura | `400` |
| La fecha debe ser posterior al último pesaje | `409` "El pesaje debe ser posterior al último (dd/mm/aaaa)." |
| El ternero debe estar `EN_RECRIA` | `409` |
| Quien registra debe ser personal de Recría (operario o vet con el área `RECRIA`) | `403` "Solo el personal de Recría puede registrar pesajes." |

La regla de personal (R-12) se resuelve con `UsersPort`. **No es autenticación**: la identidad sigue siendo el campo `performedBy` del body, como en el resto del sistema, hasta que llegue el login (feature 007).

**Ganancia diaria** = (peso − peso anterior) / días entre ambos pesajes, redondeada a 2 decimales (mitad hacia arriba). El primer pesaje no tiene ganancia (`null`). Ejemplo (AC-07): 80 kg y, 10 días después, 95 kg → (95 − 80) / 10 = **1,5 kg/día**.

### 7.4 El traspaso Guachera → Recría, de punta a punta

```mermaid
sequenceDiagram
    participant VG as Vet de guachera
    participant GS as guachera
    participant AN as animals (núcleo)
    participant RC as recria
    participant OR as Operario o vet de recría
    VG->>GS: POST /guachera/calves/{id}/exit
    GS->>AN: exit → EGRESADO_TRANSICION
    GS-->>RC: evento CalfLeftGuachera
    Note over RC: registra el aviso (contador y log)
    OR->>RC: GET /recria/ready-to-admit
    RC->>AN: list EGRESADO_TRANSICION
    OR->>RC: POST /recria/calves/{id}/admission
    RC->>AN: admitToRecria → EN_RECRIA
    RC->>RC: guarda la estadía
    OR->>RC: POST /recria/calves/{id}/weighings
    RC->>RC: valida personal, fecha y orden
    RC-->>OR: 201 con ganancia diaria
    OR->>RC: POST /recria/calves/{id}/exit
    RC->>AN: exitRecria → EGRESADO_RECRIA
    RC-->>RC: evento CalfLeftRecria
```

### 7.5 Eventos y límites

- `recria` escucha `CalfLeftGuachera` (solo el paquete público de `guachera`) y publica `CalfLeftRecria(calfId, senasaId, destination, performedBy, at)` después de un egreso exitoso. Todavía no tiene consumidores.
- ArchUnit: nadie fuera de `recria` usa `recria.internal`; `preparto` y `guachera` no dependen de `recria`; `recria` solo usa lo público de los otros módulos.

### 7.6 Datos demo

Con el perfil `demo`, un cargador de `recria.internal` (corre después del de `animals`) ingresa al ternero egresado más antiguo y le carga dos pesajes (74,0 kg hace 7 días y 81,0 kg hoy: ganancia 1,00). Lo hace por los mismos casos de uso que la API. Para que siga habiendo uno listo para ingresar, el demo de `animals` ahora trae dos terneros egresados (`AR001A0009` y `AR001A0010`).

### 7.7 Compatibilidad

- `/api/v1/calves/...` y la salida de guachera no cambian (D-03).
- El cliente conoce los dos estados nuevos (`CalfStatus`) y el adaptador los trata como "egresado" para las pantallas de preparto y guachera; la pantalla de recría es E5.
- El estado `EGRESADO_TRANSICION` dejó de ser terminal. El chequeo de SENASA duplicado conserva el comportamiento anterior (un ternero egresado libera su SENASA).

## 8. Entrega E5: Recría en el cliente

### 8.1 Qué se agregó

| Pieza | Qué hace |
|---|---|
| `modules/recria/domain/rules.ts` | Reglas puras y con test: `dailyGainLabel` ("1,50 kg/día", coma decimal; "—" si no hay pesaje previo), `weightLabel`, `daysInRecria`, `EXIT_DESTINATIONS` (Servicio / vaquillona y Feedlot) y `validateWeighing`, que repite las reglas del server con los mismos mensajes (peso mayor a 0, fecha no futura, fecha posterior al último pesaje, un decimal como máximo). |
| `modules/recria/adapters/recriaApi.ts` | Llama a las rutas `/api/v1/recria/...` (listos para ingresar, ingreso, animales, pesajes, baja, egreso). Reusa el `request` y el `ApiRequestError` de `api/calves.ts`: los errores 400/403/409 del server se muestran **tal cual** (`describeError`). |
| `hooks/useRecriaArea.ts` | Es dueño del estado del área: animales, listos para ingresar, carga, error y `refresh`. No toca el estado de otras áreas; el traspaso viene del server. |
| `hooks/useWeighings.ts` | Historial de pesajes de un ternero. |
| `views/RecriaVetPanel.tsx` | Panel del veterinario a cargo: "Listos para ingresar", "Animales", registrar pesaje, "Registrar baja" y "Egresar". Usa `VetLayout` (barra lateral en desktop, barra inferior en mobile). |
| `views/RecriaOperatorEntry.tsx` | Entrada del operario de recría: lista de animales, detalle y "Registrar pesaje". No ve ingreso, baja ni egreso (L23). Incluye el selector de usuario. |
| `components/` | `ReadyToAdmitList`, `RecriaAnimalList`, `RecriaAnimalDetail`, `WeighingForm`, `WeighingHistory`, `AdmitDialog`, `RecriaExitDialog`, `ConfirmDialog`, `LiveMessage`. |
| `hooks/useDeathRegistration.ts` (compartido) | Ahora acepta qué endpoint usar para la baja (`register`). Recría pasa `/api/v1/recria/calves/{id}/death`; las otras áreas siguen igual. |

### 8.2 Panel del veterinario

```mermaid
flowchart TD
    VS[VetShell] --> A{"Área elegida"}
    A -- Recría --> VP[RecriaVetPanel]
    VP --> L[Listos para ingresar]
    VP --> AN[Animales]
    L --> I["Ingresar + confirmación"]
    I --> RF[refresh: pasa a Animales]
    AN --> D[Detalle del animal]
    D --> W["Registrar pesaje"]
    D --> H[Historial de pesajes y ganancia]
    D --> M["Registrar baja"]
    D --> X["Egresar: destino + confirmación"]
```

### 8.3 Registrar un pesaje

```mermaid
sequenceDiagram
    actor U as Operario o vet
    participant F as WeighingForm
    participant V as validateWeighing
    participant S as Server recría
    U->>F: peso y fecha
    F->>V: validar en el cliente
    alt hay errores
        V-->>F: mensajes por campo
        F-->>U: error en línea y foco en el primero
    else válido
        F->>S: POST /api/v1/recria/calves/{id}/weighings
        S->>S: reglas (peso, fecha, personal de Recría) y ganancia diaria
        alt el server rechaza (400, 403 o 409)
            S-->>F: ApiError.message
            F-->>U: mensaje del server, tal cual
        else aceptado
            S-->>F: 201 con dailyGainKg
            F->>S: GET weighings y GET calves
            F-->>U: historial y último peso actualizados, "Pesaje registrado."
        end
    end
```

### 8.4 Ruteo

| Usuario | Vista | Qué ve |
|---|---|---|
| `OPERARIO_RECRIA` | `recria-operario` | `RecriaOperatorEntry` |
| Vet con Recría | `vet-dashboard` | `VetShell` → `RecriaVetPanel` (con selector de área si tiene varias) |
| Vet con Preparto, Guachera y Recría | `vet-dashboard` | El selector ofrece Preparto, Guachera y Recría, en ese orden |
| `PEON_GUACHERA` | `area-pendiente` | Sigue sin módulo (pendiente) |

`vetAreasOf` ahora incluye `RECRIA`, y `homeViewFor` manda al operario de recría a su vista propia.

### 8.5 Accesibilidad y diseño

- Etiquetas en todos los campos, `inputmode="decimal"` para los kilos, errores en línea con `aria-describedby` y foco en el primer campo con error.
- Los diálogos mueven el foco adentro, se cierran con Escape y devuelven el foco a quien los abrió.
- Los mensajes de éxito van en una región `aria-live="polite"`.
- Estados vacíos con texto claro; en pantallas chicas el detalle reemplaza a la lista ("Volver a la lista").

### 8.6 Pendiente para E6

Sanidad y farmacia de Recría quedaron para la entrega E6 (sección 9).

## 9. Entrega E6: Sanidad, stock y pedidos de Recría

Cierra la feature: el vet de recría ahora pide medicamentos a la farmacia, tiene stock propio y registra tratamientos. El operario no cambia: sigue sin acciones de farmacia ni de sanidad (solo el vet).

### 9.1 Qué se agregó

| Parte | Qué hace |
|---|---|
| `RECRIA` en farmacia | Es un área más de `AREAS` (etiqueta "Recría"). Pedidos, stock por área, consumo y ajuste ya se indexan por área, así que no hubo que tocar reglas. "Stock por área" del encargado la muestra sola. |
| Sección "Farmacia" del panel | Reusa `VetPharmacyOrders` (API pública del módulo `farmacia`) con `defaultArea="RECRIA"`. |
| `orderAreasFor(area)` (dominio de `farmacia`) | Decide para qué áreas puede pedir cada panel (R-10): su propia área más Tambo 1, Tambo 2 y Feedlot, que no tienen módulo. Así ningún panel pide en nombre de otra área productiva: el panel de Recría ofrece Recría, Tambo 1, Tambo 2 y Feedlot, y lo mismo vale para Preparto y Guachera. **Reemplazado por la feature 021 (sección 12).** |
| Sección "Sanidad" del panel | Lista de animales de recría; al elegir uno, se registra un tratamiento (medicamento, dosis, vía, frecuencia, motivo, observaciones) o se aplica un protocolo, y se ve su historial clínico de recría. |

Datos guardados: `farmacia` no necesita migración, porque el stock por área es una lista de entradas `{area, producto, cantidad}` y una entrada de `RECRIA` aparece recién con la primera recepción. Un test carga datos viejos sin ninguna entrada de recría y completa un pedido hasta el stock.

### 9.2 Un pedido de Recría a Farmacia, de punta a punta

```mermaid
sequenceDiagram
    participant V as Vet de recría
    participant F as farmacia (pedidos)
    participant E as Encargado de farmacia
    participant S as Stock de Recría
    V->>F: crear pedido (área RECRIA)
    F-->>V: PED-xxxx pendiente
    E->>F: iniciar preparación
    E->>F: marcar listo con cantidades entregadas
    E->>F: marcar retirado
    F->>S: recepción de lo entregado en RECRIA
    V->>S: registrar consumo (tratamiento)
    S-->>V: stock de Recría descontado
```

### 9.3 Cómo se etiquetan los registros clínicos por área

```mermaid
flowchart LR
    G[Guachera registra tratamiento] -->|area GUACHERA| ST[(useClinicalLocalStore)]
    R[Recría registra tratamiento] -->|area RECRIA| ST
    L[Registros viejos sin area] -->|cuentan como GUACHERA| ST
    ST -->|getClinica id GUACHERA| GV[Vistas de guachera]
    ST -->|getClinica id RECRIA| RV[Historial de recría]
```

- El registro de tratamiento tiene un campo opcional `area`. Si falta (datos guardados antes de E6), cuenta como `GUACHERA`: no hace falta reescribir nada.
- `getClinica(id)` filtra por área (por defecto Guachera), de modo que un ternero que pasó a recría conserva su historial de guachera aparte y las vistas de guachera nunca muestran lo de recría.
- Las funciones puras viven en `app/data/clinicalAreas.ts` y las usa el store compartido `hooks/useClinicalLocalStore`.
- Aplicar un protocolo crea un registro por fármaco, con fecha de fin según la duración, etiquetado `RECRIA`.

### 9.4 Alcance de sanidad

Se reusó el store y los protocolos de guachera. No se reusaron `ClinicalEventModal` ni `HistorialClinico`: son de 1.100 líneas cada uno y están atados al modelo de ternero de guachera (etapas, vacunas, evaluaciones). Quedó un subconjunto limpio: tratamientos manuales, protocolos aplicados e historial por animal. Los protocolos se siguen editando en la sección "Clínica" de guachera.

### 9.5 Verificación de E6

| Chequeo | Resultado |
|---|---|
| Tests de dominio y adaptador del cliente | Nuevos: pedido de `RECRIA` de punta a punta, etiquetas de área, datos viejos sin `RECRIA`, filtro por área y armado de tratamientos |
| Build del cliente | OK |
| Tests del cliente tras E6 | 89/89 (incluye `orderAreasFor`, escrito RED primero) |
| Prueba en el navegador (E6) | 20/20: la vet de recría pide Florfenicol con destino Recría (opciones: Recría, Tambo 1, Tambo 2, Feedlot); la farmacia lo ve con su área, lo prepara, lo entrega y lo marca retirado → 2 unidades en el stock de Recría; "Stock por área" muestra Recría; en Sanidad se registra un tratamiento a CAR-A0010, aparece en "Historial clínico en Recría" y queda guardado con `area: RECRIA`; mobile sin desborde; sin errores de página. |

## 10. Cómo se verificó

| Chequeo | Resultado |
|---|---|
| Suite del server (`./mvnw test`) | 102/102 tras E4 (eran 77: se sumaron las rutas de recría, la regla de ganancia diaria, los eventos y las reglas ArchUnit de recría) |
| Tests del cliente (`node --test`, incluido el de límites) | 58/58 tras E4; 78/78 tras E5 (reglas de recría, adaptador y ruteo) |
| Build del cliente | OK |
| Prueba en el navegador contra el server (perfiles `dev,demo`) | 13/13: el partero marca listo → aparece en la cola de guachera del vet; selector de área; farmacia con el área preseleccionada; recría pendiente; mobile sin desborde; sin errores de página. El contador `arrivals` confirmó que el evento llegó. |
| Prueba en el navegador de Recría (E5) | 19/19: la vet de recría ingresa AR001A0009; pesajes 80 → 95 kg en 10 días muestran 1,50 kg/día (el server devuelve `[null, 1.5]`); validación del cliente (peso 0) y error del server (pesaje no posterior al último) visibles; el operario ve animales sin ingreso, baja ni egreso; el server responde 403 a un pesaje del peón de guachera; egreso a Feedlot → `EGRESADO_RECRIA`; mobile sin desborde; el Dr. Villalba sigue con Preparto y Guachera. |
| Evaluación de riesgo (RDD) | medio, sin revisión obligatoria |

No verificado: las migraciones V5 y V6 contra un PostgreSQL real (los tests usan H2).

## 11. Lo que sigue

| Entrega | Contenido |
|---|---|
| E4 | **Hecha**: Recría en el server (sección 7). |
| E5 | **Hecha**: módulo `recria` en el cliente (sección 8). |
| E6 | **Hecha**: sanidad, stock y pedidos de Recría (sección 9). La feature 020 está completa. |

Pendientes de seguimiento:

- Sanidad de recría reusa el store de guachera pero no su modal clínico ni su historial completo (vacunas, evaluaciones, comportamiento). Si recría los necesita, hay que extraer esas piezas a un lugar compartido.
- El historial clínico y los pedidos de farmacia siguen en `localStorage` (farmacia queda local a propósito, para el back más adelante).
- Las rutas y la autenticación por rol de sanidad de recría no existen en el server: hoy es solo del cliente.

Pendientes menores:

- El admin hace 2 pedidos extra al montar.
- El botón de la cola de traslado dice "Alta de alta" en desktop. Ya estaba así antes del refactor.
- El vet no tiene acceso a registrar muerte desde el panel de Preparto. Tampoco lo tenía antes.
- Un pesaje puede tener fecha anterior al ingreso a recría: el server solo exige que no sea futura y que sea posterior al último pesaje. Definir si debe ser posterior al ingreso.
- Falta definir **qué hace el peón de guachera**. Por eso ve el aviso de "Módulo en preparación".

## 12. Feature 021: cada vet pide solo para sus áreas a cargo

Pedido del usuario: "si un veterinario no está encargado de esa area directamente no pueda realizar el pedido". Esto reemplaza la regla de E6 (`orderAreasFor`), que dejaba pedir también para Tambo 1, Tambo 2 y Feedlot.

| Parte | Qué hace |
|---|---|
| `Actor.areas` (dominio de `farmacia`) | El actor de farmacia lleva las áreas a cargo del usuario (las mismas de `usuarios`). |
| `createOrder` | Además del rol, exige que el área del pedido esté entre las áreas a cargo del vet. Si no, rechaza con "Solo podés pedir medicamentos para las áreas que tenés a cargo.". La regla vive en el dominio, así no depende de que la pantalla esconda la opción. |
| `VetPharmacyOrders` | Pide solo para el área del panel en el que está. No muestra el selector de área. Si el vet no está a cargo de esa área, muestra el mismo mensaje en lugar del carrito. |
| Datos de demo | El pedido de ejemplo para Tambo 1 pasa a Guachera, porque ningún vet está a cargo de Tambo 1. |

```mermaid
flowchart LR
    V[Vet en el panel de un área] --> Q{¿El área está entre sus áreas a cargo?}
    Q -- sí --> C[Carrito y pedido para esa área]
    Q -- no --> X["Solo podés pedir medicamentos para las áreas que tenés a cargo."]
```

Consecuencia: Tambo 1, Tambo 2 y Feedlot quedan sin pedidos nuevos hasta que tengan un vet a cargo. Los pedidos viejos para esas áreas siguen visibles en farmacia.

Verificación: tests del cliente 89/89 (la regla nueva se escribió RED primero); build OK; en el navegador, 5/5: la vet de recría ve solo "Medicamentos de Recría" y ningún selector, el Dr. Villalba en Preparto ve solo Preparto, sin errores de página.

## 13. Feature 021: corrales, dietas y lectura de comederos en Recría

Pedido del usuario: que la vet de recría sepa qué come cada corral y pueda ajustar la ración según cuánto comieron los animales, puntuando los comederos al recorrerlos. Spec: `spec/features/021-recria-corrales-dietas/spec.md` (con el plano de los 12 corrales).

### 13.1 Modelo

```mermaid
erDiagram
    RECRIA_PEN ||--o{ RECRIA_STAY : "aloja"
    RECRIA_DIET ||--o{ RECRIA_PEN : "dieta actual"
    RECRIA_PEN ||--o{ RECRIA_PEN_DIET_CHANGE : "historial de ración"
    RECRIA_PEN ||--o{ RECRIA_FEED_READING : "lecturas 1-5"
    RECRIA_PEN ||--o{ RECRIA_PEN_MOVE : "destino"
    RECRIA_PEN {
        uuid id
        int number "1 a 12"
        string name
        string location "GeoJSON opcional, vista satelital futura"
        decimal kg_per_animal_per_day "ración vigente"
    }
    RECRIA_DIET {
        uuid id
        string name
        decimal kg_per_animal_per_day "valor sugerido"
    }
    RECRIA_STAY {
        uuid calf_id
        uuid pen_id "null en estadías previas: Sin corral"
    }
```

| Parte | Qué hace |
|---|---|
| `V7__recria_pens.sql` | Crea corrales, dietas, cambios de ración, lecturas y movimientos, y suma `pen_id` (opcional) a la estadía de recría. Inserta los 12 corrales sin dieta. No toca datos existentes. |
| `PenService` (server) | Lista los corrales con su dieta, sus animales (estadías abiertas), su ración del día (kg × animales) y su última lectura. Crea dietas, cambia la ración (pide motivo si el corral ya tenía dieta), registra lecturas y mueve animales. Cada cambio queda con quién y cuándo. |
| `RecriaAccess` (server) | Autoriza con `UsersPort`: dietas, raciones y movimientos solo la vet de Recría; lecturas, el operario y la vet de Recría. Otro usuario recibe 403. |
| Ingreso a recría | Ahora exige corral ("Elegí el corral del animal.") y registra el primer movimiento. |
| Sección "Corrales" (cliente) | Grilla de los 12 corrales con dieta, kg/animal/día, animales, ración del día y última lectura. Al elegir uno: sus animales, asignar o cambiar la ración, historial de dieta, registrar lectura e historial de lecturas. El botón "Dietas" crea dietas. |
| Detalle del animal | Muestra su corral, permite moverlo (solo la vet) y muestra el historial de movimientos. |
| Vista del operario | Suma "Lectura de comederos": elige el corral y marca del 1 (vacío) al 5 (lleno), con observación opcional. |

### 13.2 La recorrida de comederos

```mermaid
sequenceDiagram
    participant O as Operario o vet
    participant S as Server (recria)
    participant V as Vet de recría
    O->>S: POST /pens/{id}/readings (1 = vacío … 5 = lleno)
    S-->>V: el corral muestra la última lectura
    V->>V: decide a mano (no hay sugerencia automática)
    V->>S: PUT /pens/{id}/diet (kg nuevos + motivo)
    S-->>V: ración del día recalculada + historial
```

### 13.3 Pensado para la vista satelital

Cada corral guarda `location`, un contorno GeoJSON opcional. La vista satelital queda para una feature posterior: mapa (Leaflet o MapLibre) con imagen satelital, corrales dibujados o importados (KML de Google Earth, o caminando el perímetro con GPS), y detección del corral donde está parado el operario. Hay que resolver el uso sin señal en el campo.

### 13.4 Verificación

| Chequeo | Resultado |
|---|---|
| Suite del server | 119/119 (17 nuevos, escritos RED primero; incluyen 403 por rol y área) |
| Tests del cliente | 108/108 (19 nuevos) |
| Build y chequeo de tipos estricto | OK |
| Migraciones en PostgreSQL 16 real | V1 a V7 aplicadas, validación del esquema de Hibernate OK, 12 corrales creados. Cierra también el pendiente de V5 y V6. |
| Prueba en el navegador | La vet crea una dieta; el ingreso sin corral se rechaza y con Corral 3 queda en el 3; asigna "Recría crecimiento" a 4 kg sin motivo; cambiar a 4,5 sin motivo se rechaza y con "comederos vacíos" queda en el historial; lectura 1 → "Vacío"; mueve el animal al Corral 5 (conteos 0 y 1, historial con 2 movimientos); el operario registra una lectura 3 en el Corral 5 y no ve dietas ni movimientos; mobile sin contenido cortado; sin errores de página. |

Arreglos encontrados al probar: los historiales mostraban el email en lugar del nombre (ahora usan el directorio de `usuarios`), y en mobile el detalle de corral, animal y sanidad quedaba cortado a la derecha porque la grilla no tenía columna definida (`grid-cols-1`, que en Tailwind 4 es `minmax(0,1fr)`).

## 14. Feature 022: alertas de ternero enfermo desde los peones

Pedido del usuario: "Los peones tendran acciones muy acotadas pero especificas por su area. El peon de recría puede crear una alerta de ternero enfermo para que al veterinario se le notifique. En guachera tambien". Spec: `spec/features/022-alertas-peones/spec.md`.

### 14.1 Cómo viaja una alerta

```mermaid
sequenceDiagram
    participant P as Peón (guachera) u operario (recría)
    participant S as Server (alerts)
    participant V as Vet a cargo del área
    P->>S: POST /alerts {ternero, síntomas, observación}
    S->>S: ¿es personal del área? ¿el ternero está en su área? ¿no tiene otra alerta abierta?
    S-->>P: 201 ABIERTA
    loop cada 15 s (y al volver a la pestaña)
        V->>S: GET /alerts?area=…&open=true
    end
    S-->>V: contador + lista
    V->>S: POST /alerts/{id}/seen → VISTA
    V->>S: POST /alerts/{id}/close {nota} → CERRADA
    P->>S: GET /alerts?reportedBy=… (Mis alertas, con la nota)
```

```mermaid
stateDiagram-v2
    [*] --> ABIERTA: el peón avisa
    ABIERTA --> VISTA: la vet la marca vista
    ABIERTA --> CERRADA: la vet la cierra con nota
    VISTA --> CERRADA: la vet la cierra con nota
    CERRADA --> [*]
```

### 14.2 Qué hace cada parte

| Parte | Qué hace |
|---|---|
| Módulo `alerts` (server) | Módulo nuevo, sin API pública hacia otros módulos. Usa `AnimalsPort` para saber en qué área está el ternero (`EN_GUACHERA` → Guachera, `EN_RECRIA` → Recría) y `UsersPort` para los permisos. Guarda una copia de caravana y SENASA en la alerta, así la lista no consulta `animals` en cada pedido. |
| `V8__calf_alerts.sql` | Tabla de alertas y de sus síntomas. No toca datos existentes. |
| Permisos | Crear: el peón de guachera para terneros en guachera, el operario de recría para terneros en recría. Ver y cerrar: la vet a cargo del área de la alerta. ArchUnit suma tres reglas: nadie depende de `alerts`, y `alerts` usa solo la API pública de los otros módulos. |
| Módulo `alertas` (cliente) | Formulario "Avisar ternero enfermo" (ternero, síntomas, observación), "Mis alertas" con estado y nota de cierre, y la bandeja de la vet con "Marcar vista", "Cerrar" e "Ir al animal". |
| Peón de guachera | Deja la vista "Módulo en preparación": su pantalla nueva tiene solo el aviso y sus alertas. |
| Operario de recría | Suma la misma sección a su pantalla. |
| Paneles de la vet | Guachera y Recría suman "Alertas" con contador, primero en el menú. "Ir al animal" abre el detalle del ternero de la alerta. |
| Consulta periódica | Cada 15 segundos, sin pedidos superpuestos. Con la pestaña oculta no consulta, y al volver consulta enseguida. |

### 14.3 Verificación

| Chequeo | Resultado |
|---|---|
| Suite del server | 141/141 (19 de alertas, escritos RED primero, y 3 reglas nuevas de ArchUnit) |
| Tests del cliente | 127/127 (19 nuevos) |
| Build y chequeo de tipos estricto | OK sobre los archivos nuevos y tocados. Guachera sigue con los mismos 44 errores de tipos previos (código legado), ninguno nuevo. |
| Migraciones en PostgreSQL 16 real | V1 a V8 aplicadas, validación de esquema OK |
| Prueba en el navegador | 22/22: el operario alerta CAR-A0010 (sin síntomas y "Otro" sin observación se rechazan; una segunda alerta del mismo ternero también); la Dra. Quiroga la ve con contador 1 sin recargar; la marca vista, "Ir al animal" abre CAR-A0010; cerrar sin nota se rechaza, con "tratado con Florfenicol" queda cerrada y el operario la ve con la nota; el peón de guachera tiene su pantalla en mobile, alerta un ternero de guachera y el Dr. Villalba la ve en Guachera y no en Recría; la Dra. Quiroga recibe 403 sobre una alerta de Guachera; sin errores de página. |

Arreglos que pidió el verificador independiente: (1) los errores de pedido (síntoma desconocido, JSON roto, `area=FOO`, id que no es UUID) caían en el manejador global de inventario y devolvían 404 o 500; ahora `alerts` los responde con 400 y el formato `ApiError` ("La solicitud no es válida.", "Parámetro inválido: area."). (2) "Una alerta abierta por ternero" era solo un chequeo previo y dos avisos simultáneos podían duplicarla; ahora la columna única `open_calf_id` (el ternero mientras la alerta no está cerrada, null al cerrarla) lo garantiza en la base, y el choque se responde con el mismo 409.

Arreglos encontrados al probar: "Ir al animal" solo cambiaba de sección; ahora abre el ternero (`initialSelectedId` en `AnimalsSection` de recría, `initialDetailId` en `HistorialClinico` de guachera). La bandeja no se actualizaba al volver a la pestaña hasta el siguiente ciclo de 15 s; ahora consulta apenas la pestaña vuelve a estar visible.

