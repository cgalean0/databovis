# Tasks — Feature 008: costo de producción por ternero

## 0. Definición

- [x] T01. Documentar el consumo del período y la pérdida de vida completa sin doble conteo. Evidencia: [D-006 a D-008 y ejemplo](spec.md#reglas-de-cálculo-confirmadas).
- [x] T02. Delimitar archivos, responsabilidades y pruebas en el [plan](plan.md).
- [x] T03. Aprobación de ambos desarrolladores confirmada por el usuario el 15/12/2026 (revisión del otro desarrollador por Discord).

## 1. Cálculo y datos

- [x] T04. Escribir y ejecutar pruebas inicialmente fallidas para AC-03 a AC-06 y AC-10 a AC-12, con importes ficticios. RED: node --test informó ERR_MODULE_NOT_FOUND antes de crear productionCosts.ts.
- [x] T05. Implementar el cálculo puro por etapa y período y la pérdida de vida completa. Verificar el ejemplo y los casos límite. GREEN: 8 pruebas del cálculo y 8 de la 007 pasaron en UTC y America/Argentina/Catamarca con `node --test --test-isolation=none src/utils/*.test.ts`.
- [ ] T06. Documentar fuentes, unidades, fecha base y conversión de alimentación y sanidad por etapa (AC-02, AC-03).
- [x] T07. Completar egresos y bajas desde la API existente. Probar fallos parciales sin afectar salud (AC-05, AC-12).

## 2. Presentación y cierre

- [ ] T08. Integrar el bloque en Administración: total, desglose, mortalidad, costo por egresado, nota de referencia y avisos (AC-01 a AC-07). El bloque está en Costos → Producción. Desde el #53 calcula con el costo por animal de la 026 y los precios de la 025 (D-12 de la 026), así que la nota de referencia de AC-02 ya no aplica.
- [x] T09. Verificar los tres períodos y capturar la vista móvil, tablet y escritorio (AC-06 a AC-08).
- [ ] T10. Ejecutar pruebas y compilación según el plan (AC-09), registrar evidencia, actualizar el roadmap y preparar la revisión.

## Evidencia parcial

- T05: se reescribió el cálculo separando permanencia, costo por etapa y agregación. Coincidió con el cálculo anterior en 320 casos válidos. La prueba de tarifa inválida pasó de un total NaN a un resultado nulo.

- T06 parcial: [precios, cantidades y recorrido](plan.md#de-los-precios-y-el-ternero-al-resultado). Leche e iniciador documentados; falta validar Preparto, sanidad y cobertura de alimentación. Dos pruebas de referencias y 18 pruebas totales correctas; compilación directa con Vite correcta.
- T10: `pnpm build` se detuvo con ERR_PNPM_VERIFY_DEPS_BEFORE_RUN (pnpm.overrides). La compilación directa con `node_modules/.bin/vite build` pasó. El chequeo TypeScript aislado registra tres errores de tipos previos en api/adapters.ts:65-67.
- T07: 3 pruebas de carga, fallo parcial y cancelación. Verificación independiente de lotes de ocho, orden e identidad. La prueba de navegador simuló un 503 en un egreso: salud siguió visible y costos mostró datos incompletos.
- T08 parcial: integrado el subtotal de leche e iniciador y los conteos reales de bajas y egresos. No publicar importes completos hasta cerrar T06.
- T08 presentación: costos al final del panel, subtotal destacado y conteos separados de los importes pendientes. Chromium con datos simulados a 320, 390, 820 y 1440 px, 24 pruebas de Node y compilación directa con Vite correctas.
- T09: Chromium con API simulada a 390, 820 y 1440 px. Capturas locales del bloque, tres períodos sin repetir consultas ni desbordar el ancho. Importes estables para el mismo corte.
- T10 parcial: 22 pruebas de Node y compilación directa Vite correctas. Falta comprobar tarifas completas y resolver el comando de pnpm.
