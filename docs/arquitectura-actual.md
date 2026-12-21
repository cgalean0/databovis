# Arquitectura actual — DataBovis

> Estado verificado en el código. Ojo: `spec/constitution/tech-stack.md` quedó desactualizada — afirma que `animals` no existe y que el frontend no tiene cliente HTTP; hoy ambas cosas sí existen.

```mermaid
flowchart TB
    U["Usuario: Partero · Veterinario · Encargado General"]
    U -->|"navegador / móvil"| FE

    subgraph FE["FRONTEND client/ — React 18 + Vite 6 + Tailwind 4 + Radix/shadcn, sin router (useNavigation)"]
        direction TB
        App["app/App.tsx — layout, roles (mock), navegación"]
        Pre["modules/preparto — alta, dashboard, VetDetail"]
        Gua["modules/guachera — cola traslado, admisión, egreso, historial"]
        Cli["modules/clinica — protocolos (store local)"]
        Adm["modules/admin — salud/eficiencia (consume calves)"]
        UI["app/components/ui — primitivas Radix"]
        Seed["data/seed.ts — datos demo residuales"]
        MockAuth["hooks/useAuth.ts — auth mock en memoria"]
        App --> Pre & Gua & Cli & Adm
        Pre & Gua & Cli & Adm --> UI
    end

    subgraph APIclient["Capa API frontend"]
        CalvesApi["api/calves.ts — fetch /api/v1/calves + adapters.ts (Calf → Ternero)"]
    end
    Pre --> CalvesApi
    Gua --> CalvesApi
    Adm --> CalvesApi
    App --> CalvesApi
    Cli -.->|"sin API: estado local"| Seed
    MockAuth -.->|"sin backend de usuarios"| App

    subgraph BE["BACKEND server/ — Java 21 · Spring Boot 4.2 · monolito modular package-by-feature"]
        direction TB
        Sec["shared/config — SecurityConfig (dev: permit-all, CSRF off; resto: HTTP Basic), Swagger, Time, Redis (type:none)"]
        subgraph Animals["gbovi.animals — IMPLEMENTADO"]
            ACon["internal/controller CalfController /api/v1/calves: POST alta · GET lista/detalle/eventos · ready-for-transfer · POST ready · admission · death · exit (409 si transición inválida)"]
            ASvc["internal/service CalfServiceImpl — máquina de estados + validación SENASA"]
            ARepo["internal/repository CalfRepository · Calf / CalfEvent / CalfTreatment"]
            APort["AnimalsPort / AnimalsPortAdapter (contrato público)"]
            ACon --> ASvc --> ARepo
            ASvc -.-> APort
        end
        subgraph Inventory["gbovi.inventory — IMPLEMENTADO, sin cliente frontend"]
            ICon["internal/controller ProductController /api/products + StockManagerController /api/stock"]
            ISvc["service Product/StockManager + MapStruct mappers"]
            IRepo["repository Product / StockManager"]
            IPort["InventoryPort (contrato público, nadie lo consume aún)"]
            ICon --> ISvc --> IRepo
        end
        Seeders["internal/config: DemoDataSeeder (perfil demo) · DatasetSeeder (perfil seed: 24 meses)"]
        Seeders --> ARepo
        Sec -.-> ACon & ICon
        Animals -.->|"sólo vía contrato público (ArchUnit); hoy sin uso cruzado"| Inventory
    end

    CalvesApi -->|"REST JSON · nginx proxya /api en compose; en dev local requiere backend en :8080"| ACon
    ICon -.->|"sin uso desde el front"| FE

    subgraph Infra["Infra / persistencia según perfil"]
        PG[("PostgreSQL 16 — perfil dev · Flyway V1 baseline + V2 calves + V3 ready_by_partero + V4 death_category · ddl-auto=validate")]
        H2[("H2 en memoria — perfil demo · create-drop, sin Flyway")]
        Redis[("Redis 7 — opcional, perfil redis; default cache type:none")]
        PG -.->|"dev / dev,seed"| ARepo & IRepo
        H2 -.->|"dev,demo local"| ARepo & IRepo
        Redis -.->|cache apagado por defecto| BE
    end

    subgraph Compose["infra/docker-compose.yml"]
        DCFE["frontend (nginx, :5173) sirve SPA y proxya /api"]
        DCBE["backend (:8080, perfil dev,seed por defecto)"]
        DCPG["postgres (:5433→5432, volumen pgdata)"]
        DCFE --> DCBE --> DCPG
    end
    Compose -.->|"misma topología que arriba"| BE
```

## Lectura rápida

- **Conectado punta a punta:** Pre-parto / Guachera / Admin → `api/calves.ts` → `CalfController /api/v1/calves` → `CalfServiceImpl` (estados `EN_PREPARTO → ready → EN_GUACHERA → EGRESADO_TRANSICION`, `MUERTO`) → JPA.
- **Existe pero desconectado:** `inventory` completo en backend (`/api/products`, `/api/stock`), sin cliente en el front y sin consumo desde `animals`.
- **Solo frontend/local:** Clínica/protocolos y parte de Guachera (`useClinicalLocalStore`, `seed.ts`), auth mock (`useAuth.ts`). No hay features backend `users` ni `sanity`.
- **Persistencia dual:** `dev` = PostgreSQL + Flyway; `dev,demo` = H2 en memoria sin Flyway; `dev,seed` (default en compose) siembra 24 meses de historia con `DatasetSeeder`.
- **Sin router ni typecheck estricto:** navegación propia; no hay `tsconfig.json` versionado.
