# DataBovis 🐄

![](image.png)

Sistema de gestión sanitaria y control del ciclo de vida de terneros en guachera. Diseñado para optimizar la toma de datos en el campo, eliminar el registro en papel y prevenir la resistencia a medicamentos mediante alertas de sobredosificación y protocolos estandarizados.

## Problema que resuelve
En establecimientos con picos de hasta 1.000 terneros en parición, el seguimiento médico en papel genera ineficiencia operativa y riesgo sanitario por re-administración de tratamientos. DataBovis centraliza el historial clínico del animal desde su nacimiento hasta su liberación o baja.
Permitiendo a los medicos veterinarios una mejor aplicación de sus conocimientos con datos en tiempo real del estado de sus pacientes.

## Características Principales
- **Alta y Ciclo de Vida:** Registro de nacimiento, pesaje, estado (`EN_GUACHERA`, `LIBERADO`, `MUERTO`) y motivo de baja.
- **Búsqueda Rápida:** Filtrado dinámico por número de caravana (visual o electrónica).
- **Protocolos Sanitarios:** Carga automatizada de planes de tratamiento predefinidos (ej. Neumonía, Diarrea).
- **Historial Clínico Cronológico:** Ficha médica del animal con alertas de tratamientos recientes.

## Especificaciones y workflow

La fuente de verdad funcional y técnica vive en [`spec/`](spec/README.md). Antes de implementar una feature, leer `spec/constitution/` y el `spec.md` correspondiente. El estado del roadmap está en [`spec/constitution/roadmap.md`](spec/constitution/roadmap.md).

## Stack Tecnológico
- **Frontend:** React 18 + Vite 6 + Tailwind CSS
- **Backend:** Java 21 + Spring Boot 4.2
- **Persistencia:** PostgreSQL 16 + Flyway
- **Cache:** Redis 7 (perfil `redis`, opcional; no se usa en la v1)
- **Documentación:** Swagger + OpenAPI
- **Calidad:** JUnit 5

## Estructura de carpetas

```text
databovis/
├── client/                         # Frontend React 18 + Vite 6 + Tailwind
│   ├── src/
│   │   ├── app/                    # App shell, componentes UI y dashboard
│   │   ├── modules/                # preparto, guachera, admin
│   │   ├── components/             # Componentes compartidos
│   │   ├── data/                   # Datos semilla / mock
│   │   ├── hooks/                  # useAuth, useNavigation
│   │   ├── types/                  # ternero, farmacia, stock
│   │   ├── utils/                  # dates, consumption, export, stages
│   │   ├── styles/                 # Tailwind, tema y fuentes
│   │   └── main.tsx
│   ├── public/assets/
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
│
├── server/                         # Monolito Spring Boot 4.2 / Java 21
│   ├── src/main/java/com/databovis/gbovi/
│   │   ├── GboviApplication.java
│   │   ├── inventory/              # Contexto de inventario
│   │   │   ├── InventoryPort.java          # Facade público
│   │   │   ├── DescuentoStockRequest.java  # DTO de entrada del facade
│   │   │   ├── InventoryPortAdapter.java   # Implementación del facade
│   │   │   └── internal/                   # Implementación interna
│   │   │       ├── controller/             # ProductController, StockManagerController
│   │   │       ├── service/                # Interfaces de servicio
│   │   │       ├── service/impl/           # ProductServiceImpl, StockManagerServiceImpl
│   │   │       ├── repository/             # Spring Data JPA
│   │   │       ├── model/                  # Product, StockManager
│   │   │       ├── dtos/                   # DTOs de request/response
│   │   │       ├── mappers/                # MapStruct
│   │   │       ├── enums/                  # Category, MovementType
│   │   │       └── exceptions/             # Manejo de errores del contexto
│   │   ├── animals/                # Package reservado (sin implementación)
│   │   ├── sanity/                 # Package reservado (sin implementación)
│   │   ├── users/                  # Package reservado (sin implementación)
│   │   └── shared/config/          # Security, Persistence, Swagger, Redis
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   ├── application-dev.yml
│   │   ├── application-redis.yml
│   │   └── db/migration/V1__baseline.sql
│   ├── src/test/java/com/databovis/gbovi/
│   │   ├── GboviApplicationTests.java
│   │   └── ArchitectureTest.java
│   ├── pom.xml
│   └── mvnw / mvnw.cmd
│
├── infra/                          # Stack unificado (docker compose)
│   ├── docker-compose.yml          # PostgreSQL 16 + backend + frontend (nginx)
│   ├── backend.Dockerfile
│   ├── frontend.Dockerfile
│   ├── nginx.conf
│   └── .env.example
│
├── docs/
├── .gitignore
├── image.png
└── README.md
```
