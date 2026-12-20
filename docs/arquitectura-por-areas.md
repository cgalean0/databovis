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
| `app/views/PendingAreaView.tsx` | El aviso "Módulo de X en preparación", para usuarios cuya área todavía no tiene módulo: el peón de guachera y los usuarios de recría. |

```mermaid
flowchart TD
    U[Usuario elegido en el selector] --> R{rol}
    R -- PARTERO --> PP[Entrada de operario de Preparto]
    R -- ADMIN --> AD[Administración]
    R -- ENCARGADO_FARMACIA --> FA[Farmacia]
    R -- VETERINARIO --> V{"vetAreasOf(user)"}
    V -- "una o más con panel" --> VS[VetShell]
    V -- "ninguna (solo Recría)" --> PE[Módulo en preparación]
    R -- "PEON_GUACHERA / OPERARIO_RECRIA" --> PE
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
| `modules/guachera` | `GuacheraVetPanel`, `useGuacheraArea` | Panel del vet de guachera: vista general, "Listos para trasladar" (cola de traslado), animales, clínica, historial, leche, exportar y farmacia. Carga los terneros `EN_GUACHERA`. |
| `modules/admin` | `AdminEntry` | Tablero de administración. Lee los datos de preparto y guachera **a través de sus API públicas** (`usePrePartoArea`, `useGuacheraArea`). |
| `modules/farmacia` | `FarmaciaDashboard`, `VetPharmacyOrders` | Sin cambios de dominio. `VetPharmacyOrders` recibe `defaultArea`, así que, dentro del panel de cada área, el pedido arranca con esa área elegida. Tambo 1, Tambo 2 y Feedlot siguen disponibles como destinos. |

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

- Nadie fuera de `animals`, `inventory`, `users`, `preparto` o `guachera` puede usar el `internal` de esos módulos.
- `preparto` **no depende** de `guachera`.
- `guachera` solo puede usar lo **público** de `preparto`, es decir, el evento.

### 6.5 Ciclo de vida del ternero

```mermaid
stateDiagram-v2
    [*] --> EN_PREPARTO: alta (partero)
    EN_PREPARTO --> EN_PREPARTO: marcar listo (readyByPartero)
    EN_PREPARTO --> EN_GUACHERA: ingreso (vet de guachera)
    EN_GUACHERA --> EGRESADO_TRANSICION: egreso a las 8 semanas
    EN_PREPARTO --> MUERTO
    EN_GUACHERA --> MUERTO
    EGRESADO_TRANSICION --> EN_RECRIA: ingreso (vet de recría) · E4
    EN_RECRIA --> EGRESADO_RECRIA: egreso (Servicio / Feedlot) · E4
    EN_RECRIA --> MUERTO: baja · E4
    MUERTO --> [*]
    EGRESADO_RECRIA --> [*]
```

Hoy (E3), el egreso de guachera sigue dejando el ternero en `EGRESADO_TRANSICION`. En E4 ese estado pasa a significar "listo para recría": el vet de recría lo ingresa y el ternero pasa a `EN_RECRIA`. Los terneros que ya están en `EGRESADO_TRANSICION` son datos ficticios y también se van a ofrecer para ingresar.

## 7. Cómo se verificó

| Chequeo | Resultado |
|---|---|
| Suite del server (`./mvnw test`) | 77/77 (eran 69: se sumaron directorio, rutas por área, eventos y reglas ArchUnit) |
| Tests del cliente (`node --test`, incluido el de límites) | 58/58 |
| Build del cliente | OK |
| Prueba en el navegador contra el server (perfiles `dev,demo`) | 13/13: el partero marca listo → aparece en la cola de guachera del vet; selector de área; farmacia con el área preseleccionada; recría pendiente; mobile sin desborde; sin errores de página. El contador `arrivals` confirmó que el evento llegó. |
| Evaluación de riesgo (RDD) | medio, sin revisión obligatoria |

No verificado: la migración V5 contra un PostgreSQL real (los tests usan H2).

## 8. Lo que sigue

| Entrega | Contenido |
|---|---|
| E4 | Recría en el server: estados `EN_RECRIA` y `EGRESADO_RECRIA`, listener de `CalfLeftGuachera`, ingreso, pesajes (operarios y vet; ganancia diaria = (peso actual − anterior) / días), bajas, egreso con destino `SERVICIO` o `FEEDLOT`. |
| E5 | Módulo `recria` en el cliente: listos para ingresar, animales, pesajes, bajas y egreso. |
| E6 | Sanidad de recría (tratamientos con área), stock propio y pedidos a farmacia (`RECRIA` como área de farmacia). |

Pendientes menores:

- El admin hace 2 pedidos extra al montar.
- El botón de la cola de traslado dice "Alta de alta" en desktop. Ya estaba así antes del refactor.
- El vet no tiene acceso a registrar muerte desde el panel de Preparto. Tampoco lo tenía antes.
- Falta definir **qué hace el peón de guachera**. Por eso ve el aviso de "Módulo en preparación".
