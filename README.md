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

## Stack Tecnológico
- **Frontend**: React + Vite 
- **Backend:** Java + Springboot
- **Base de Datos** PostgreSQL
- **UI:** Tailwind CSS
- **Documentación:** Swagger + OpenAPI

## Estructura del proyecto

```
com.databovi
├── GboviApplication.java
├── shared/                        # Excepciones globales, SecurityConfig, base entities
│
├── inventory/                      # Código traído de ibovi
│   ├── InventoryPort.java        # (public) Única interfaz que ve el resto del sistema
│   ├── DescuentoStockRequest.java # (public) DTO record de entrada
│   └── internal/                  # TODO lo de adentro es package-private (sin 'public')
│       ├── Producto.java          # @Entity (table: inventario.productos)
│       ├── MovimientoStock.java   # @Entity (table: inventario.movimientos)
│       ├── ProductoRepository.java
│       ├── InventarioServiceImpl.java
│       └── InventarioController.java # Endpoints propios de gestión de compras/stock
│
├── animals/                      # Preparto, Guachera, Caravanas SENASA
│   ├── Ternero.java
│   ├── TerneroService.java
│   ├── TerneroRepository.java
│   └── TerneroController.java
│
├── sanidad/                       # Tratamientos médicos y protocolos
│   ├── Tratamiento.java
│   ├── TratamientoService.java    # Inyecta InventarioPort (NUNCA ProductoRepository)
│   └── TratamientoController.java
│
└── usuarios/                      # Roles (Partero, Veterinario, Peón)
```
