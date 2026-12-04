# Databovis control guachero

# Contexto del problema

En la actualidad existen dos areas dentro de la producción separadas entre sí. Cada una lleva un rol y actividad diferente pero actúan sobre el mismo individuo un ternero.

# 1.Áreas dentro del sistema

### 1.1. Pre-Parto

El animal desde el momento que nace hasta las primeras 24hs de vida se encuentra a cargo del personal de pre-parto, los mismos son encargados de brindar los primeros pasos de atención y registro de estos animales. Ellos son los encargados de generar la primer ficha de registro de estos animales, la misma se puede ver en la siguiente imágen. 

![](assets/rDSLIU2ZjfEWeP50uiVevqvOry22PZ_XxcvWBcEmDTw=.png)

Esta ficha contiene la siguiente información:

1. Fecha de nacimiento
2. Hora de parto
3. Nro. identificatorio del ternero (Regido por SENASA con un formato específico)
4. Tipo de parto (Ax donde x es el numero de personas que asistieron el parto).
5. Calostrado.
6. Calidad del calostro.
7. Hora de calostrado.
8. Tratamiento y hora de tratamiento si es aplicado
9. Examen visual (Se para o tiene reflejo de succión)



Esta ficha es única por animal. Es la misma que debe ser llevada al area de guachera para que el veterinario en esa area le brinde el ingreso.



### 1.2. Guachera

Todos los dias se hace la búsqueda de los terneros del area de pre-parto por parte de los empleados de guachera, quienes son encargados del traslado de los animales y de las fichas identidificatorias. Una vez llegan a guachera con los terneros, las fichas son entregadas al personal veterinario que este a cargo del area.

Este controla las fichas y los animales que van a ingresar y les brinda el ingreso a guachera desde ese momento.

En esta etapa es donde se encuentra la parte más fuerte del sistema. El tiempo de los terneros en esta area es de 2 meses contados desde el día en que ingresaron.

En esta area el veterinario lleva en una agenda todo lo que hace en el día, desde tratamientos, movimientos de animales, movimientos de personal, cambios en los litros de leche, consumo de alimentos en el día, medicamentos utilizados en el día, etc.

Las anotaciones tienen la siguiente forma:

![](assets/LjxOOv1V31znhX_FmjZcnH5EJHTjcB-K8-ZSE0QhIYw=.png)

Esto es ilegíble para cualquiera que quiera leer lo que sucedió en el día y más aún, es tedioso para el veterinario búscar fechas hacia atrás el tratamiento que venia dando a diversos terneros.

A medida que los animales van cumpliendo más semanas de vida se les aumenta la cantidad de leche que consumen, cada semana nueva comienza el martes donde se hace el cambio de litros de toda la producción, como se ve en la imágen. Hacer estos cálculos a mano también puede ser automatizado para que no sea tedioso para el veterinario.

Una vez que el animal cumple los 2 meses de vida son enviados durante una semana a un corral de transición donde se los acostrumbra con otro tipo de alimentación antes de pasar al area de recría donde ya conviven con animales más grandes y no consumen más leche. Esta area esta fuera del sistema por el momento.



## Diagrama de secuencia de la actividad diaria

```mermaid
sequenceDiagram
    autonumber
    actor P as Personal Pre-parto
    actor G as Empleado Guachera
    actor V as Veterinario

    Note over P: Primeras 24 horas de vida del ternero
    P->>P: Brinda primeros auxilios y atención inicial
    P->>P: Registra ternero y genera ficha inicial (Estado: EN_PREPARTO)

    Note over G,V: Rutina diaria de traslado
    G->>P: Busca los terneros listos para traslado.
    P-->>G: Lista de terneros y fichas asociadas
    G->>P: Retira terneros y fichas físicas
    P-->>G:
    G->>G: Traslada animales hacia el área de guachera

    Note over G,V: Recepción y alta en guachera
    G->>V: Entrega terneros y fichas identificatorias
    V-->>G:
    V->>V: Audita correspondencia física (Animal vs. Ficha)

    
    V->>V: Confirma recepción y autoriza alta (Estado: EN_GUACHERA)
```



***



# 1. Propósito y Alcance del Sistema

##### 1.1 Propósito

Especificar los requerimientos funcionales y operativos del sistema de gestión ganadera **DataBovi** (v1.0), destinado a reemplazar los registros en papel de las áreas de **Pre-parto** y **Guachera** por una plataforma web centralizada con trazabilidad individual por ternero.

##### 1.2 Alcance (In-Scope / Out-of-Scope)

* **Dentro del alcance:**
* Registro de nacimientos y atención primaria en Pre-parto (primeras 24 horas).
* Gestión de traslado, admisión, historial clínico, protocolos sanitarios y cálculo de raciones lácteas en Guachera.
* Control de inventario independiente de insumos veterinarios y alimentos por área.
* Tablero de indicadores operativos y sanitarios para el Encargado General.
* **Fuera del alcance (v1.0):**
* Gestión de asistencia, horarios o movimientos del personal.
* Seguimiento productivo en las etapas de Corral de Transición (una vez egresado de Guachera) y Recría.
* Modelos predictivos de Inteligencia Artificial (reservado para versiones posteriores una vez consolidado el historial de datos).

***

#### 2. Actores y Roles del Sistema



| Actor                     | Permisos y Responsabilidad                                                                                                                                                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Personal de Pre-parto** | Alta de nacimientos (`EN_PREPARTO`), registro de atención primaria, bajas en Pre-parto y stock de su área.                                                                                                                                                                                         |
| **Peón de Guachera**      | **Acceso de solo lectura** sobre el listado de terneros en `EN_PREPARTO` listos para retiro (\$\ge 24\text{h}\$), con permiso acotado únicamente para **registrar una observación/novedad de impedimento de traslado** sobre un ternero. Sin permisos para modificar estados ni historial clínico. |
| **Veterinario**           | Único autorizado para dar el alta en Guachera (`EN_PREPARTO`\$\rightarrow\$`EN_GUACHERA`), gestionar protocolos, tratamientos, raciones y egresos.                                                                                                                                                 |
| **Encargado General**     | Solo lectura sobre reportes y KPIs globales.                                                                                                                                                                                                                                                       |







***

#### 3. Máquina de Estados del Ternero

Todo individuo registrado en el sistema debe transitar estrictamente por los siguientes estados:

* `EN_PREPARTO`: Estado inicial desde el registro de nacimiento hasta que el Veterinario autoriza su ingreso a Guachera. Los animales con **>= 24hs** de vida se muestran en la cola **"Listos para retirar"**.
* `EN_GUACHERA`: Estado activo asignado directamente por el Veterinario al confirmar la recepción física en Guachera y validar la caravana SENASA.
* `EGRESADO_TRANSICION`: Estado terminal positivo al completar las 8 semanas de lactancia y ser derivado al corral de transición.
* `MUERTO`: Estado terminal aplicable desde `EN_PREPARTO` o `EN_GUACHERA` (con registro obligatorio de fecha, hora y causa presunta).



```mermaid

stateDiagram-v2
    direction TB

    [*] --> EN_PREPARTO : Registrar nacimiento (RF-01)

    state EN_PREPARTO {
        [*] --> Primeras24h
        Primeras24h --> ColaDeRetiro : >= 24hs de vida (Visible para Vet y Peón)
        ColaDeRetiro --> ColaDeRetiro : Peón registra novedad\nde impedimento (RF-04)
    }

    EN_PREPARTO --> EN_GUACHERA : Veterinario valida y da alta directa (RF-05)
    EN_PREPARTO --> MUERTO : Registrar baja (Fecha, hora, causa)

    state EN_GUACHERA {
        [*] --> Semana1
        Semana1 --> Semanas2a8 : Martes (>= 7 días)
        Semanas2a8 --> CicloCompleto : 8 semanas (56 días)
    }

    EN_GUACHERA --> EGRESADO_TRANSICION : Veterinario autoriza egreso (RF-11)
    EN_GUACHERA --> MUERTO : Registrar baja en guachera

    EGRESADO_TRANSICION --> [*]
    MUERTO --> [*]
```

***

#### 4. Requerimientos Funcionales

##### 4.1 Módulo de Pre-parto

* **RF-01 (Alta de nacimiento):** El sistema debe permitir al Personal de Pre-parto registrar un nuevo ternero con los siguientes atributos obligatorios:
* **Identificador oficial SENASA:** Cadena de 10 caracteres normalizada sin espacios, validada mediante la expresión regular:`^[A-Z]{2}[0-9]{3}(?:[A-Z][0-9]{3}|[A-Z]{2}[0-9]{2}|[A-Z]{3}[0-9])[0-9]$`(compuesta por CUIG de 5 caracteres + código individual secuencial `A000`–`ZZZ9` de 4 caracteres + 1 dígito verificador). Debe ser única entre los animales activos en el sistema.
* **Fecha y hora de nacimiento:** Timestamp (`YYYY-MM-DD HH:MM`).
* **Tipo de parto:** Código `A0` (sin asistencia) o `Ax`, donde **x**  indica la cantidad de operarios intervinientes.
* **Calostrado y calidad:** Booleano (`Sí`/`No`). Si es `Sí`, son obligatorios la hora de suministro (`HH:MM`) y la medición de refractómetro en grados Brix (`NUMERIC(4,1)`, rango `[0.0, 40.0]`).
* **Evaluación clínica inicial:** Dos indicadores booleanos independientes: estación (`se_para`: `Sí`/`No`) y reflejo de succión (`reflejo_succion`: `Sí`/`No`).
* **RF-02 (Tratamiento en Pre-parto):** El sistema debe permitir asociar cero o más tratamientos iniciales al ternero antes de su traslado, registrando fármaco, dosis y hora de aplicación.
* **RF-03 (Registro de bajas en Pre-parto):** El sistema debe permitir registrar la muerte de un ternero en estado `EN_PREPARTO` y contabilizar diariamente el total de nacidos vivos, trasladados vivos y muertos en el área.

##### 4.2 Módulo de Transferencia y Admisión

* **RF-04 (Listado de traslado):** El sistema debe exhibir tanto al Peón de Guachera como al Veterinario el listado de terneros en `EN_PREPARTO` con **>= 24hs** desde su nacimiento. El Peón de Guachera podrá adjuntar una observación de novedad sobre un individuo (ej. *"no se incorpora / decaído, no apto para traslado"*), la cual quedará visible como alerta para el Veterinario sin alterar el estado del animal y además para el personal de preparto para revisarlo.
* **RF-05 (Despacho y recepción):** El Veterinario ejecutará la transición directa de `EN_PREPARTO` a `EN_GUACHERA` tras auditar físicamente el animal recibido y validar su identificador SENASA, inicializando en ese instante su Semana 1 de lactancia.e2

##### 4.3 Módulo de Gestión Clínica y Alimentaria en Guachera

* **RF-06 (Historial clínico único):** El sistema debe consolidar en una línea de tiempo cronológica todos los eventos de un ternero (nacimiento, calostrado, ingreso, tratamientos, vacunaciones, cambios de dieta y observaciones) accesibles mediante búsqueda por identificador SENASA.
* **RF-07 (Plantillas de protocolos sanitarios):** El Veterinario debe poder crear, editar y eliminar protocolos predefinidos asociados a una patología, especificando: nombre de la patología, **nivel de prioridad clínica por defecto** (`ALTA`, `MEDIA`, `BAJA`), y la secuencia de fármacos con dosis, vía de administración y duración en días.
* **RF-08 (Aplicación de protocolos y agenda diaria):** Al asignar un protocolo o tratamiento individual a un ternero, el Veterinario debe confirmar o sobrescribir el **nivel de prioridad clínica** (`ALTA`, `MEDIA`, `BAJA`).
* La agenda diaria del Veterinario debe desplegar las tareas pendientes ordenadas en primer lugar por prioridad (`ALTA` > `MEDIA` > `BAJA`) y, a igualdad de prioridad, por orden cronológico de inicio del tratamiento (los más antiguos primero para evitar interrupciones en esquemas de antibióticos).
* **RF-09 (Cálculo automático de ración láctea):** Cada ternero en estado `EN_GUACHERA` inicia en **Semana 1** de lactancia al momento de su alta (`fecha_ingreso_guachera`).
* Todos los días martes a las `00:00`, el sistema evaluará cada animal activo en `EN_GUACHERA`:
  * Si el animal aún se encuentra en Semana 1, avanzará a **Semana 2** únicamente si han transcurrido **al menos 7 días completos** desde `fecha_ingreso_guachera`. En caso contrario, conservará la ración de Semana 1 hasta el martes siguiente.
  * Una vez superada la Semana 1, el animal incrementará en +1 su semana de lactancia cada martes consecutivo hasta alcanzar la **Semana 8**.
* La cantidad de litros diarios asignados se determinará cruzando la semana de lactancia vigente contra una **tabla de configuración de raciones** editable por el Veterinario (donde se definen los litros/día correspondientes a las semanas 1 a 8).
* **RF-10 (Registro de parámetros diarios de Guachera):** El sistema debe permitir al Veterinario registrar parámetros operativos a nivel de lote de Guachera:
  * **Control térmico de leche (por turno):** Registro de temperatura de la leche/sustituto en grados Celsius (`NUMERIC(4,1)`) previo a cada toma diaria, estructurado en dos eventos obligatorios por día: **Turno Mañana** y **Turno Tarde**.
  * **Consumo diario de alimento:** Cantidad total de alimento balanceado suministrado en el día expresada en kilogramos (`NUMERIC(6,2)`).
  * **Movimientos internos:** Cambios de corral dentro del área de Guachera.
* **RF-11 (Alerta de egreso):** El ciclo estándar de permanencia en Guachera queda establecido en **8 semanas (56 días)** contados a partir de `fecha_ingreso_guachera` (o al completar la Semana 8 del cronograma lácteo).
* Cumplido este plazo, el sistema marcará al ternero como **"Listo para egreso"** en el panel del Veterinario, habilitando el cambio de estado a `EGRESADO_TRANSICION`. Si el ternero permanece en `EN_GUACHERA` más allá de las 8 semanas por prescripción veterinaria (ej. retraso de crecimiento o convalecencia), se contabilizará como **egreso demorado** para el indicador de eficiencia del Encargado General (RF-14).



##### 4.4 Módulo de Control de Inventario (Farmacia y Alimento)

* **RF-12 (Gestión de stock por área):** El sistema debe mantener inventarios separados para el depósito de Pre-parto y el depósito de Guachera, registrando ingresos de mercadería, lote, fecha de vencimiento y stock actual por unidad de medida (ml, dosis, kg, unidades).
* **RF-13 (Descuento automático y alertas):** Cada vez que se confirme la aplicación de un tratamiento (RF-02, RF-08) o se registre el consumo diario de alimento (RF-10), el sistema debe descontar automáticamente la cantidad utilizada del stock del área correspondiente y emitir una alerta cuando un insumo caiga por debajo de su umbral mínimo configurable.

##### 4.5 Módulo de Reportes e Indicadores (Encargado General)

* **RF-14 (Tablero de KPIs):** El sistema debe calcular y mostrar, filtrable por rango de fechas, los siguientes indicadores:
* Total de terneros ingresados vivos a Guachera vs. total nacidos en Pre-parto.
* Tasa de mortalidad discriminada por área (`EN_PREPARTO` vs. `EN_GUACHERA`).
* Porcentaje de terneros egresados en tiempo y forma (cumpliendo el plazo estipulado sin retrasos por enfermedad).
* Promedio de temperatura de leche suministrada en el período.
* **Temperatura promedio de la leche:** Media aritmética de las lecturas registradas en el rango de fechas seleccionado, con posibilidad de desglosar el promedio por turno (**Mañana** vs. **Tarde**) para detectar desviaciones térmicas entre operarios o equipamiento.
* Ranking de incidencias de patologías diagnosticadas.

***

#### 5. Requerimientos No Funcionales

* **RNF-01 (Acceso multiplataforma):** La interfaz web debe ser responsiva, operando correctamente en navegadores móviles (para uso a campo en Pre-parto y corrales) y pantallas de escritorio (para análisis y administración).
* **RNF-02 (Trazabilidad y auditoría):** Ningún registro clínico, movimiento de estado o baja de stock puede ser eliminado físicamente de la base de datos; las correcciones deben generar registros de auditoría con marca de tiempo y usuario responsable.
* **RNF-03 (Disponibilidad operativa):** Dado el entorno rural de operación, el sistema debe garantizar la integridad transaccional ante cortes intermitentes de red, evitando registros duplicados por reintentos de envío.

***

#### 6. Diagrama de Secuencia flujo de trabajo con Databovis

Se eliminan las fichas físicas del flujo, reemplazándolas por transiciones de estado en la base de datos central:

```mermaid
sequenceDiagram
    autonumber
    actor P as Personal Pre-parto
    actor G as Empleado Guachera
    actor V as Veterinario
    participant S as Sistema DataBovi

    Note over P,S: Primeras 24 horas de vida
    P->>S: Registra nacimiento y evaluación inicial
    S-->>P: Crea ficha digital (Estado: EN_PREPARTO)

    Note over G,S: Rutina diaria de traslado
    G->>S: Consulta terneros listos (>24hs)
    S-->>G: Retorna lista de IDs SENASA en EN_PREPARTO
    G->>S: Confirma retiro físico del lote
    S-->>G: Actualiza estado a EN_TRASLADO

    Note over G,V: Recepción y alta en Guachera
    G->>V: Entrega terneros físicamente en Guachera
    V->>S: Consulta lote en estado EN_TRASLADO
    V->>V: Audita caravana física vs. datos en pantalla
    V->>S: Confirma recepción y valida alta
    S-->>V: Actualiza estado a EN_GUACHERA y calcula ración inicial

```

***

