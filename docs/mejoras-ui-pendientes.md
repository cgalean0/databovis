# Mejoras de UI/UX pendientes

Auditoría del 2026-12-20 sobre todos los módulos del cliente (`preparto`, `guachera`, `clinica`, `recria`, `alertas`, `farmacia`, `admin`, `usuarios`) y el shell de la app (`app/`).

- **Skills aplicadas:** `web-design-guidelines` (Vercel Web Interface Guidelines) y `vercel-react-best-practices` en la lectura de código; después `ui-ux-pro-max` y `responsive-design` en una medición en el navegador (sección 10).
- **Criterio extra:** uso real en el campo (celular con una mano, sol directo, señal débil o nula, guantes).
- **Método:** secciones 1 a 9, lectura del código (contraste y altura táctil estimados por las clases de Tailwind). Sección 10, medición real en Chrome sin interfaz, con el perfil `dev,demo`.
- **Prioridad:** **Alta** = bloquea a un usuario, falla de accesibilidad, riesgo de datos o roto en móvil. **Media** = molesta o confunde. **Baja** = pulido.

## Resumen

Las pantallas nuevas (recría, alertas, farmacia) ya siguen buenas prácticas: etiquetas asociadas, foco al primer error, `role="alert"`, objetivos de 44 px, tarjetas en móvil. Los problemas grandes están en tres lugares:

1. **Datos que mienten.** Hay cifras inventadas mostradas como reales (reporte de admin, tratamientos de hoy, fechas fijas). Además, errores de red que se ven como "no hay nada" y un modo offline que solo simula.
2. **Señal débil.** Ningún envío tiene timeout, reintento ni cola. Una alerta o un parto cargado sin señal se pierde o deja el botón colgado.
3. **Módulos viejos (preparto, guachera, admin).** Tienen formularios sin etiquetas asociadas, botones de 24 a 32 px, tablas anchas sin versión móvil y acciones destructivas sin confirmación.

## 1. Datos que mienten o se pierden (Alta)

| ID | Problema | Dónde | Propuesta |
|---|---|---|---|
| D-01 | "Reporte de Traspaso" con cifras inventadas (45 ingresados, 2,2 % mortalidad, "Julio 2026"); `ingresados.length \|\| 89` fabrica un 89 | `admin/views/AdminReport.tsx:22-60, 106` | Calcular con datos reales; mientras tanto, bloquear "Descargar PDF" y marcar "Datos de ejemplo" |
| D-02 | Dashboard de admin con métricas fijas (tiempo promedio 45 días, mortalidad 2,2 %, calostro 71 %) e indicador "Conectado" siempre verde | `admin/views/AdminDashboard.tsx:167, 692-693, 754-765` | Calcular o quitar; atar "Conectado" al estado real |
| D-03 | "Tratamientos de hoy" es un mock fijo (`INITIAL_GROUPS`) que ven los vets | `guachera/components/TratamientosHoyView.tsx:~20-90`, montado en `GuacheraVetPanel.tsx:184` | Conectarlo a los tratamientos reales u ocultarlo |
| D-04 | Fechas y campo fijos: "Vie 18 dic", "La Mascota"; prefijo `03201-` en la cola de traslado; email `veterinario@campo.com` de respaldo en auditoría | `TratamientosHoyView.tsx:162`, `GuacheraOverview.tsx:184-185`, `GuacheraTransferQueue.tsx:~140, ~230`, `GuacheraEtapas.tsx:~365` | Derivar de la fecha, del campo y del usuario; usar `formatAnimalId` |
| D-05 | Modo offline del partero simulado: "sincronizar" espera 1,8 s sin pedir nada, y el guardado ignora `offline` | `preparto/hooks/usePrePartoState.ts:76-89`, `PrePartoOperatorEntry.tsx:50`, `ParteroDashboard.tsx:61-90` | Implementar una cola real o quitar el toggle y el banner |
| D-06 | Errores de red tragados (`catch {}`): el vet ve "No hay terneros marcados como LISTO" o datos viejos como actuales | `preparto/hooks/usePrePartoArea.ts:29-31`, `guachera/hooks/useGuacheraArea.ts:~31` | Exponer `loading`, `error` y "actualizado hace X", con botón "Reintentar" |
| D-07 | La bandeja de alertas muestra "No hay alertas abiertas" (y el peón "Todavía no avisaste…") cuando la primera carga falló | `alertas/components/AlertInbox.tsx:49-67`, `MyAlertsList.tsx:20-31`, `alertas/hooks/usePolledResource.ts` | Distinguir "sin datos" de "lista vacía"; mostrar "No pudimos cargar las alertas" |
| D-08 | Datos clínicos solo en `localStorage` (tratamientos, ediciones, protocolos, etapas, pesos, leche), sin aviso: no se ven desde otro equipo y se pierden al borrar el navegador | `hooks/useClinicalLocalStore.ts`, `recria/components/SanidadSection.tsx`, `guachera/views/GuacheraEtapas.tsx`, `GuacheraLitros.tsx` | Persistir en el servidor; como mínimo, aviso "Guardado solo en este dispositivo" |
| D-09 | Fechas en UTC (`toISOString().slice(0,10)`): después de las 21:00 el registro de leche se guarda al día siguiente y el contador "Hoy" del partero cuenta mal | `GuacheraLitros.tsx:~132`, `ParteroDashboard.tsx:43-46`, `GuacheraEtapas.tsx:~340` | Fecha local en un helper único de `utils/dates` |
| D-10 | Editar el peso en Etapas reescribe `fechaIngreso` en cada tecla (distorsiona la ganancia diaria) y un campo vacío guarda 0 | `GuacheraEtapas.tsx:~520-570` | Guardar al confirmar, validar, no tocar la fecha |
| D-11 | Un peso inválido en el ingreso del vet de preparto se descarta en silencio y confirma sin peso | `preparto/views/VetDetail.tsx:96-101` | Mostrar el error |

## 2. Señal débil y offline (Alta)

| ID | Problema | Dónde | Propuesta |
|---|---|---|---|
| R-01 | `fetch` sin timeout ni `AbortController`: con señal débil el botón queda en "Enviando…" por minutos, sin poder cancelar ni reintentar | `api/calves.ts:108-125`, `alertas/adapters/alertsApi.ts` | `AbortSignal.timeout(15_000)` en escrituras; mensaje "Tardó demasiado. Probá de nuevo." |
| R-02 | Sin cola de envíos: una alerta, lectura, pesaje o parto cargado sin señal no se guarda. `index.html` promete "register calves offline" | todos los formularios de campo | Cola local con reenvío al volver `online` y estado "pendiente de envío"; como mínimo, conservar el borrador |
| R-03 | Errores sin cuerpo (502/504) se muestran en inglés: `Request failed (502)`; "No se pudo conectar con el servidor." no dice qué hacer | `api/calves.ts:98`, `alertsApi.ts:59` | Texto en español según el estado: "Revisá la señal y volvé a intentar." |
| R-04 | El polling no reacciona a `online`, no tiene backoff y re-renderiza todo cada 15 s aunque nada cambie | `alertas/hooks/usePolledResource.ts:38, 60-62` | Escuchar `online`; espaciar los reintentos tras errores; conservar la referencia si los datos no cambiaron |
| R-05 | Solo las alertas se refrescan: "Listos para ingresar", animales, corrales y la lista del vet de preparto son una foto de la carga inicial | `recria/hooks/usePens.ts`, `useRecriaArea.ts`, `preparto/views/PrePartoVetPanel.tsx:33-34` | Mover `usePolledResource` a un módulo compartido y reusarlo |
| R-06 | Carrera en `useList`: si cambia el corral o el animal, una respuesta vieja puede pisar la nueva | `recria/hooks/useHistory.ts:16-30` | Cancelar las respuestas viejas, como en `useWeighings` |
| R-07 | N+1: un `getCalf` por cada ternero activo; admin monta tres áreas a la vez (~6 listas, EN_GUACHERA dos veces, más N detalles) | `guachera/hooks/useGuacheraState.ts:120-160`, `admin/views/AdminEntry.tsx:21-28` | Endpoint de lista con `readyForExit`; cargar cada área al entrar |

## 3. Avisos y feedback (Alta / Media)

| ID | Prioridad | Problema | Dónde | Propuesta |
|---|---|---|---|---|
| F-01 | Alta | En el celular, la barra inferior no muestra contadores: la vet no ve cuántas alertas tiene | `app/components/VetLayout.tsx:79-101, 241-253` | Badge en `BottomTab` (rojo si hay alertas ABIERTA) y `aria-label` "Alertas, 3 abiertas" |
| F-02 | Media | El contador de alertas suma VISTA y ABIERTA, sin distinción; las alertas nuevas no se destacan | `RecriaVetPanel.tsx:58`, `GuacheraVetPanel.tsx:93`, `AlertInbox.tsx:71-83` | Contar solo las ABIERTA, ordenarlas primero y con borde rojo |
| F-03 | Alta | La confirmación de "guardado" del operario aparece arriba de la página, fuera de vista, y nunca se limpia | `recria/views/RecriaOperatorEntry.tsx:38-58`, `TreatmentForm.tsx:50-51` | Mensaje junto al formulario que lo originó, que se limpie a los ~5 s |
| F-04 | Alta | El orden de la vista del operario en móvil es Animales → Alertas → Comederos: para avisar un ternero enfermo hay que bajar por toda la lista | `RecriaOperatorEntry.tsx:39-58` | Pestañas o anclas ("Avisar · Pesar · Comederos"), con "Avisar ternero enfermo" primero |
| F-05 | Media | Sin aviso de alerta nueva cuando la vet está en otra sección: no hay `aria-live`, sonido ni título de pestaña con contador | `alertas/` | Título "(2) Databovis" y anuncio `aria-live` |
| F-06 | Media | Errores y estados sin `role="alert"` ni `role="status"` | `ClinicalEventModal.tsx:~538`, `AdmissionDialog.tsx:~214`, `ExitDialog.tsx:~100-122`, `GuacheraTransferQueue.tsx:~100`, `VetPharmacyOrders.tsx:74-75`, `FarmaciaDashboard.tsx:110-113`, `AdminHealthPanel.tsx:37-41` | Agregar el rol y enfocar el campo inválido |
| F-07 | Media | Jerga técnica en la UI: "readiness", "409", "backend", "la API", "JSON", "marcados como LISTO" | `ExitDialog.tsx:~100-117`, `AdminHealthPanel.tsx`, `GuacheraReportes.tsx`, `VetIngresos.tsx:64` | Reescribir en el idioma del campo |

## 4. Acciones destructivas sin confirmación (Alta / Media)

| ID | Prioridad | Acción | Dónde |
|---|---|---|---|
| X-01 | Alta | "Eliminar protocolo" borra al instante, con un botón de 28 px pegado a "Editar" | `clinica/components/ProtocolosManager.tsx:187-197` |
| X-02 | Alta | "Egresar" y "Registrar muerte" dentro del menú "Agregar Evento" (menú sin teclado ni Escape) | `guachera/components/AnimalExpandedDetail.tsx:440-495` |
| X-03 | Alta | "Volver" del formulario de parto descarta todo sin preguntar (botón de 32 px sin nombre) | `preparto/components/PrePartoForm.tsx:200-206` |
| X-04 | Media | "Editar" en Litros borra el registro guardado antes de volver a guardarlo | `GuacheraLitros.tsx:~253` |
| X-05 | Media | Marcar un tratamiento aplicado y "Marcar los N aplicados", sin deshacer | `TratamientosHoyView.tsx` |
| X-06 | Media | "Marcar LISTO" pegado a "Registrar muerte", sin confirmar | `preparto/views/ParteroDashboard.tsx:196-200` |
| X-07 | Media | "Aplicar protocolo" crea varios tratamientos de una vez | `recria/components/TreatmentForm.tsx:54-58, 109` |
| X-08 | Baja | "Quitar" medicamento de un protocolo; "Limpiar" importación en admin; activar o desactivar productos | `ProtocolosManager.tsx:298`, `AdminDashboard.tsx:675`, `ProductsSection.tsx:60-65` |

Propuesta: un `ConfirmDialog` compartido o un toast con "Deshacer"; y separar las acciones peligrosas en un menú "Más".

## 5. Formularios y accesibilidad (Alta / Media)

| ID | Prioridad | Problema | Dónde |
|---|---|---|---|
| A-01 | Alta | Etiquetas sin `htmlFor`/`id`: no hay nombre accesible y tocar la etiqueta no enfoca el campo | `PrePartoForm.tsx` (16 campos), `GuacheraEtapas.tsx:388-448`, `GuacheraLitros.tsx:228-256`, `AdmissionDialog.tsx:190-215`, `VetDetail.tsx:76`, `AdminDashboard.tsx:707-745`, `GuacheraReportes.tsx:~100-130` (checkboxes y archivo) |
| A-02 | Alta | Interruptores hechos con `<button>`, sin `role="switch"` ni `aria-checked`, de 24 px de alto | `PrePartoForm.tsx:516-524, 687-695` |
| A-03 | Alta | Checkbox de medicamento dibujado con un icono, sin `role="checkbox"`, de ~24 px | `ClinicalEventModal.tsx:~665-680` |
| A-04 | Alta | Modales caseros sin `role="dialog"`, trampa de foco ni Escape | `GuacheraEtapas.tsx:322-380`, `VetLayout.tsx:169-231` (menú "Más") |
| A-05 | Media | Grupos de opciones sin `aria-pressed` ni `radiogroup` (el estado se ve solo por color) | `PrePartoForm.tsx:602-635`, `ClinicalEventModal.tsx:~548-570`, `AdminHealthPanel.tsx:21-34`, `AdminDashboard.tsx:225-232` |
| A-06 | Media | Pestañas con `role="tab"` incompletas (sin `tabpanel` ni flechas) | `GuacheraOverview.tsx:313-345`, `TratamientosHoyView.tsx:~200-235` |
| A-07 | Media | Teclado equivocado en el celular: sin `inputMode="numeric"`/`"decimal"` en caravana, botón, madre, peso, temperatura y Brix; textos libres aceptados como número | `PrePartoForm.tsx:289-359`, `GuacheraLitros.tsx`, `GuacheraEtapas.tsx`, `ClinicalEventModal.tsx:1031, 1134` |
| A-08 | Media | Mensajes de error que no dicen qué hacer: "Formato caravana inválido" (son 10 dígitos), "Requerido" suelto | `PrePartoForm.tsx:296, 327, 354` |
| A-09 | Media | Botones repetidos sin identificar el ternero ("Cerrar", "Marcar vista" en cada tarjeta) | `AlertInbox.tsx:86-103` |
| A-10 | Media | Casi no hay `focus-visible` (barra inferior, vistas de guachera); inputs con `focus:` en lugar de `focus-visible:` | transversal |
| A-11 | Media | Gráficos sin texto alternativo ni tabla; el color (rojo y verde) es la única pista | `AdminHealthCharts.tsx:53-107`, `AdminHealthStages.tsx:95-110` |
| A-12 | Baja | Encabezados mal jerarquizados (`<p>` como título, `h3` como título de vista); iconos sin `aria-hidden` en admin y preparto | `AdminHealth*`, `GuacheraTransferQueue.tsx:~50` |

Propuesta transversal: un `Field` compartido. Farmacia ya tiene uno bueno: etiqueta + `aria-describedby` + foco al error. Preparto, guachera y admin deberían reusarlo, en lugar de mantener dos sistemas de formulario.

## 6. Móvil y uso en el campo (Alta / Media)

| ID | Prioridad | Problema | Dónde |
|---|---|---|---|
| M-01 | Alta | Grillas fijas que se rompen en 360 px (`grid-cols-3` con `text-5xl`, `grid-cols-2 gap-8`) | `AdminDashboard.tsx:398, 689`, `GuacheraLitros.tsx:~106` |
| M-02 | Alta | Botones de 24 a 32 px (`px-3 py-1.5 text-xs`, `p-1.5` + icono de 14 px) en las acciones principales | `GuacheraEtapas.tsx:~125-270`, `GuacheraReportes.tsx`, `ProtocolosManager.tsx`, `TratamientoScreenMobile.tsx:~255`, `VetIngresos.tsx:82-87`, `AdminReport.tsx:67`, `DeathFormModal.tsx:181-195`, `ParteroDashboard.tsx:61-74` |
| M-03 | Media | Tablas de 5 a 8 columnas solo con scroll lateral (el patrón de farmacia y de la cola de traslado, tarjetas en móvil, es el que hay que copiar) | `GuacheraEtapas.tsx`, `GuacheraLitros.tsx`, `GuacheraReportes.tsx`, `VetIngresos.tsx:51-103`, `AdminDashboard.tsx:454, 554, 650` |
| M-04 | Media | Tipografía de 9 a 11 px, ilegible a pleno sol | `MobileAnimalDetail.tsx:76` (`text-[9px]`), `HistorialClinico.tsx`, `AnimalExpandedDetail.tsx`, `TabletAnimalDetail.tsx`, `VetLayout.tsx:93`, farmacia (stock) |
| M-05 | Media | Contraste bajo: `--muted-foreground` `#7D6E5A` sobre `#F5F0E8` da ≈4,3:1; `text-white/20-50` en barras oscuras; colores hex fijos sin tokens | `styles/theme.css:18`, `RoleSwitcher.tsx:18`, `VetLayout.tsx:44, 59, 127`, `FarmaciaDashboard.tsx:78, 96`, `GuacheraOverview.tsx` |
| M-06 | Media | `h-screen` en móvil corta el contenido; la barra de guardado del parto no respeta `safe-area-inset-bottom`; el diálogo de cierre de alerta usa `90vh` con el teclado abierto | `DashboardLayout.tsx:39`, `PrePartoForm.tsx:703`, `CloseAlertDialog.tsx:58` |
| M-07 | Media | Entre 1024 y 1279 px no hay barra inferior ni sidebar | `VetLayout.tsx:233-263` vs `useViewportTier` |
| M-08 | Media | Navegación sin URL: el botón Atrás de Android sale de la app, y recargar pierde la sección y el animal abierto | todos los paneles (`useState`) |
| M-09 | Media | Carga lenta en 3G: todas las vistas se importan juntas (incluido Recharts); el dashboard de admin tiene un bloque `{false && …}` muerto con gráficos | `app/App.tsx:2-8`, `AdminDashboard.tsx:210` |
| M-10 | Media | Pesaje de muchos animales: lista → animal → tipear → volver, y el foco no vuelve al peso | `recria/components/WeighingForm.tsx:29-51` |
| M-11 | Media | Pedidos de farmacia solo con "+" (24 toques para pedir 24). El selector de ternero de los peones pasa a U-02 | `AlertForm.tsx:66-81`, `VetPharmacyOrders.tsx:280-307` |
| M-12 | Media | Acciones del animal ("Registrar baja", "Egresar") al final de una página larga | `recria/components/RecriaAnimalDetail.tsx:117` |
| M-13 | Media | El carrito de farmacia del vet se pierde al cambiar de pestaña | `preparto/views/PrePartoVetPanel.tsx:67-81` |
| M-14 | Media | El aviso de "usuarios locales" (directorio de respaldo) se oculta en el celular | `RoleSwitcher.tsx` |

## 7. Funcionalidad faltante detectada

- El vet de preparto no puede registrar una muerte; solo el partero (confirmado).
- El botón "Refrescar" de la vista general de guachera no tiene `onClick`; "Regenerar" del reporte de admin no hace nada.
- El modal de peso de `VetDetail` es código muerto (nunca recibe `onVetAction`).

## 8. Pulido (Baja)

`transition-all` en más de 20 lugares; `key={i}`; "..." en lugar de "…"; "1 productos", "(N fármacos)" sin singular; copy duplicado "Alta de alta" (`GuacheraTransferQueue`) y "Clinica" sin tilde (`VetBottomNav`); "animals" en inglés (`GuacheraLitros.tsx:~128`); `sr-only` "Close" en inglés (`ui/sheet.tsx:77`); componentes duplicados entre módulos (`LiveMessage`, `formStyles`, `useStaffName`, patrón de foco en diálogos); `index.html` sin `theme-color`, `color-scheme` ni título por vista, con la descripción en inglés; sin error boundary (un fallo de render deja la pantalla en blanco); `prefers-reduced-motion` no contemplado; enlaces externos de costos sin `target`/`rel`; ~44 errores previos de TypeScript estricto en guachera.

## 9. Orden sugerido

| Paso | Qué | Esfuerzo | Por qué primero |
|---|---|---|---|
| 1 | D-01 a D-04 y D-07: sacar o marcar los datos inventados y distinguir error de "vacío"; V-01/V-02; U-01 (paginación) y U-02 (número del ternero en los peones) | Medio | Hoy se pueden tomar decisiones clínicas con información falsa |
| 2 | F-01 + F-02: contador de alertas en la barra inferior del celular, solo las ABIERTA | Bajo | Sin esto, el aviso del peón puede pasar inadvertido |
| 3 | R-01 + R-03: timeout y mensajes en español con paso siguiente | Bajo | Evita botones colgados con mala señal |
| 4 | X-01 a X-03: confirmación en eliminar protocolo, separar egreso y muerte, confirmar salir del parto | Bajo-medio | Riesgo de pérdida por un toque equivocado |
| 5 | D-06 + R-05: errores visibles, reintento y refresco en preparto y guachera | Medio | Una falla de red hoy parece "no hay terneros" |
| 6 | A-01/A-02 + M-02 en `PrePartoForm` (con el `Field` de farmacia) | Medio | Es el formulario que más usa el personal de campo |
| 7 | F-03/F-04: reorganizar la vista del operario | Medio | Uso con una mano |
| 8 | Decidir D-05/R-02 (offline real) y D-08 (datos clínicos en el servidor) | Alto | Es la única forma de eliminar el riesgo de perder datos; requiere decisión de producto |
| 9 | M-08, M-09, M-01/M-03: URL por sección, carga por vista, grillas y tablas móviles | Medio | Calidad general en el campo |

## 10. Medición en el navegador (ui-ux-pro-max + responsive-design)

Barrido automático con Chrome sin interfaz sobre 8 perfiles (partero, peón de guachera, operario de recría, vet de preparto, vet de guachera, vet de recría, admin, farmacia) y 6 anchos: 360, 390, 768, 1024, 1280 y 1440 px. Se midieron 156 de 168 combinaciones de pantalla y ancho; no se llegó a "Nuevo Ternero" ni a "Balances" por el script de navegación, no por la app. En cada pantalla se midió: scroll horizontal, objetivos táctiles menores a 44 px (solo en móvil), texto menor a 12 px, contraste WCAG calculado sobre los colores reales, controles sin nombre y presencia de `h1`. No hubo errores de JavaScript en ninguna pantalla.

Lo que confirma la medición:

- **Sin scroll horizontal en ninguna pantalla ni ancho.** El layout general aguanta; los problemas son internos de cada tarjeta.
- **Contraste (M-05) medido:** `--muted-foreground` da **4,36:1** sobre el fondo (pasa por poco en texto grande, falla en texto normal) y las pestañas inactivas, chips y encabezados de tabla dan **3,63:1**. Aparece en casi todas las pantallas: subtítulos, "TERNEROS", "Ver inactivos", contadores de farmacia, encabezados de la tabla de Leche, chips "Machos"/"Hembras". Para uso a pleno sol conviene apuntar a 7:1 en el texto de datos.
- **Texto de 10 a 11 px (M-04) en todas las pantallas:** etiquetas de la barra inferior ("Alertas", "Más", "Leche"), "USUARIO", "ÁREA", códigos de producto (`MED-0009`), stock en movimientos, sexo en tarjetas. El dashboard de admin tiene 32 textos de 11 px (ejes y leyendas de gráficos).
- **Objetivos táctiles chicos (M-02) medidos a 390 px:** selector de área Preparto/Guachera (40 px de alto, en todas las pantallas del vet), "Editar"/"Eliminar protocolo" (**28×28**), filtros de Animales y Exportar (34 a 43 px), toggle ONLINE del partero (36 px), períodos del admin (34 px), "Generar documento", "Ver todos" y "Recalcular faltantes" de farmacia (**19 px de alto**, son enlaces de texto), checkbox "Ver inactivos" (13×13).
- **Controles sin nombre (A-01) medidos:** en Leche, los inputs de hora, litros y Brix y el selector de atraso no tienen etiqueta; en Exportar, el input de archivo; en admin, 4 enlaces externos.
- **Sin `h1` (A-12):** todas las secciones de los paneles de vet de guachera y de recría.

Problemas nuevos que solo se ven renderizados:

| ID | Prioridad | Problema | Dónde | Propuesta |
|---|---|---|---|---|
| V-01 | Alta | A 360 px las tres tarjetas de Leche (Hembras, Machos, Total) se cortan: "LITROS/TOM", "TOTAL GENERAL" y "(2 EN RECIBIDOR · 0 CORRALES)" quedan recortados o partidos letra por letra | `GuacheraLitros.tsx:98` (`grid-cols-3` con `text-4xl` y `p-5`) | `grid-cols-1 sm:grid-cols-3`, o una fila compacta con el número y la unidad en una línea |
| V-02 | Alta | La caravana en las tarjetas (Animales, Mis Registros del partero) usa una tipografía tan grande que a 360 px se parte en dos líneas por el guion: "CAR-" / "A0008". Es el dato que el peón busca con la vista | lista de Animales (`GuacheraOverview.tsx:~85-95`), `ParteroDashboard.tsx:~152-161` | `whitespace-nowrap` y tamaño fluido (`clamp()` o `text-2xl sm:text-3xl`); como mínimo, cortar después del guion con `&shy;`/`<wbr>` en el lugar correcto |
| V-03 | Media | En el celular, el encabezado (selector de usuario + selector de área) ocupa ~135 px de 740 antes del contenido, y conviven tres navegaciones: menú hamburguesa, selector de área y barra inferior | `DashboardLayout.tsx`, `RoleSwitcher.tsx`, `AreaSelector` | El selector de usuario es de desarrollo: en producción va dentro del menú. El área puede ir como pestaña dentro de la barra o en "Más" |
| V-04 | Media | Los chips de filtro de Animales se cortan al borde derecho ("En tr…") sin indicar que hay más | lista de Animales del vet de guachera | Degradado al borde o `flex-wrap` |
| V-05 | Media | Títulos de tarjeta largos se parten en tres líneas en móvil ("Ingresos Futuros — Listos para Ingresar") y el contador al lado queda en otra columna ("2 LISTOS DE 7 TOTALES") | `VetIngresos.tsx` | Título corto ("Listos para ingresar") y contador debajo |
| V-06 | Media | A 1024 px (tablet apaisada) el vet de recría ve el menú hamburguesa y no la barra lateral: se pierde el acceso directo a las secciones y el contador de alertas | `VetLayout.tsx` (breakpoint `xl`) | Mostrar la barra lateral desde `lg` (1024 px), o la barra inferior hasta 1279 px; ya listado como M-07 y confirmado |
| V-07 | Baja | El estado vacío de Alertas es correcto, pero también se ve cuando la carga falló (D-07 confirmado visualmente: es el mismo texto) | `AlertInbox.tsx` | Ver D-07 |

Guías de `ui-ux-pro-max` que aplican directo:

- *Contextual live badge updates* (severidad alta): el contador de alertas debe anunciarse como "3 alertas abiertas" con un único `role="status"`, no como un número suelto. Complementa F-01/F-05.
- *Contrast readability* (alta): texto oscuro sobre fondo claro; el gris sobre beige actual es el antipatrón "gray on gray". Para el campo, subir `--muted-foreground` a un tono que dé ≥7:1.
- *Truncation* (media): contenido largo con recorte controlado y forma de expandir, nunca cortes arbitrarios. Aplica a V-01, V-02 y V-05.

Guías de `responsive-design` que aplican directo:

- **Mobile-first con breakpoints por contenido:** las grillas de 3 columnas fijas (Leche, admin) nacieron en escritorio; arrancar en 1 columna y subir.
- **Tipografía fluida:** los números y códigos grandes (caravanas, totales) con `clamp()` en lugar de un tamaño fijo, así entran en 360 px sin partirse.
- **Container queries:** las tarjetas de animal se usan en lista, en detalle de tablet y en el panel lateral; con `@container` adaptan su layout al ancho real de la tarjeta y no al de la pantalla.
- **Viewport height:** `h-screen` → `h-dvh` (ya listado como M-06).

Paso extra en el orden sugerido: V-01 y V-02 son de esfuerzo bajo y entran junto con el paso 1.

## 11. Arreglos pedidos por el usuario (2026-12-20)

Requisitos definidos por el usuario sobre la base de esta auditoría. Textos originales:

> "todas las tablas que listen los animales deben ser paginadas, no se deben mostrar todos por cantidad"

> "en los peones, debe ser un campo para ingresar el número del ternero, mas no buscarlo el a mano."

| ID | Prioridad | Arreglo | Dónde aplica | Notas de implementación |
|---|---|---|---|---|
| U-01 | Alta | **Paginar toda lista o tabla de animales.** Nunca mostrar todos los animales de una vez, sin importar la cantidad | Animales de guachera (lista y tablet), Etapas, Litros, Reportes, Exportar datos; Animales y "Listos para ingresar" de recría; animales de un corral (`PenDetail`); `VetIngresos` y "Mis Registros" del partero; tablas de admin (`AdminDashboard.tsx:454, 554, 650`); cola de traslado | Hoy solo `HistorialClinico` pagina (`PAGE_SIZE = 5`, en el cliente). El servidor devuelve la lista completa (`GET /api/v1/calves` sin `page`/`size`, `api/calves.ts:127`); la paginación real debe ser en el servidor con `Pageable` (como ya hace inventario) y un componente `Pagination` compartido en el cliente, con "Mostrando 1–20 de 143". Conservar la página al volver del detalle. Se complementa con M-03 (tarjetas en móvil) y R-07 (N+1) |
| U-02 | Alta | **Los peones ingresan el número del ternero en un campo**, en lugar de elegirlo de una lista | Formulario de alerta (`AlertForm.tsx:66`, hoy un `<select>` con todos los terneros), pesaje, lectura y tratamiento del operario de recría (`RecriaOperatorEntry`, que hoy muestra la lista de animales para elegir) | Campo con `inputMode="numeric"`, foco automático y teclado numérico. Al escribir, validar contra el servidor y mostrar el ternero encontrado (caravana, sexo, corral) para confirmar antes de enviar; si no existe: "No encontramos el ternero 1234 en tu área". Definido por el usuario: "Que tipee solo los últimos dígitos y además indique si es M o H para saber por las dudas". El peón escribe los últimos dígitos de la caravana y elige Macho/Hembra (dos botones grandes); la búsqueda filtra por sufijo y sexo dentro de su área. Si hay una sola coincidencia se muestra para confirmar; si hay varias, se listan solo esas para elegir; si el sexo no coincide con el ternero encontrado, se avisa. Supuesto a confirmar: mínimo de 3 dígitos. El escáner de caravana (botón ya presente en Animales) puede llenar el mismo campo |

Ambos entran en el paso 1 del orden sugerido, junto con los datos inventados y V-01/V-02.

## Estado

- **2026-12-21, paso 1 hecho** en `feature/023-mejoras-ui-paso1` (ver `odd/tasks/mejoras-ui-paso1.md`): D-01 a D-04, D-07, V-01, V-02, U-01 y U-02. La paginación se aplica a lo que se muestra; la paginación en el servidor queda junto con R-07, porque hoy las mismas listas alimentan contadores y gráficos. "Tratamientos de hoy" se quitó hasta que existan tratamientos guardados en el servidor (D-08).
