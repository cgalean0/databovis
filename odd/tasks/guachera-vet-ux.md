# Feature 026 — Guachera vet UX (docs/cosas-que-agregar.md)
Objective: rework the guachera veterinarian panel, pens, navigation and guachera pharmacy as written in docs/cosas-que-agregar.md, with the decisions of 2026-12-21.
Branch: feature/026-guachera-vet-ux (from fix/hallazgos-prioridad-alta). Delivery: ask-on-risk. Tests: client `node --test $(find src -name "*.test.ts")` + `npx vite build`; server `./mvnw -q test`.

## Specs

S1 — Distribution cards open a treatments screen. "Vamos a generar una nueva pantalla, donde dependiendo de la tarjeta que se toque en el dashboard en la parte de "Distribución" (Jaulas, Transición, Recibidor, Corral) nos permita como veterinario mostrar aquellos tratamientos que tenemos que realizar en esa area."
  Decision (L3): "corral son corrales de machos y transicion corrales de hembras. Entonces el boton corrales pasa a llamarse corrales machos y filtra solo corrales de machos y transicion solo filtra corrales de hembras."

S2 — Remove weaned cards. "vamos a borrar las tarjetas de DESLECHADA/DESLECHADO de distribucion ya que no aporta nada util."

S3 — Milk at the end. "la toma de temperatura de leche irá al final del dashboard. Luego de la distribución." / "mover las cards de "Toma de la mañana" y "Toma de la tarde" hacia el final del dashboard del veterinario en guachera."

S4 — Today's treatments preview. "La card de tratamientos de hoy no debe listar todos los tratamientos juntos, debemos listar dos (ya que solo es una vista previa)y permitir un hover interno en ese container."
  "Las card dentro de esa view no me gusta. Quita ternero y deja lo siguiente: 0011 => Numero grande 32px font mono / Dosis del tratamiento / lo demas igual"
  Assumption: "hover interno" = the container shows two items and scrolls internally for the rest.

S5 — Ready-to-transfer pagination. "La seccion de listos para trasladar debe ser paginada y ademas solo mostrar 5 elementos por pagina."

S6 — Remove Leche section; delay becomes an animal event. "Quitar esta sección [...] Y la opción de atraso debe moverse como evento del animal en la seccion ANIMALES (agregar evento)."
  Decision (L2): "El evento "atrasar" debe estar disponible tambien para ser aplicado a cada corral."

S7 — Today's treatments inside Clínica. "Debe vivir dentro de la seccion CLINICA ya que es ahi donde se definen protocolos y demás."

S8 — Pens: capacity and mobile layout. Decision (L2): capacity "Fijalo en 12 entonces." (no change). "El frontend se rompe un poco en mobile ya que no tiene en cuenta el menú inferior." (docs/image.png)

S9 — Pen settings: search to add. "Agregar un campo de búsqueda donde pueda ser buscado por numero del animal para agregarlo al corral."

S10 — Pen "Aplicar evento". "Agregar un boton "Aplicar evento" donde se encuentren dos eventos "Aplicar tratamiento" y "Egresar" (Egresar y deslechar son lo mismo.)" plus the delay event (S6).
  Egresar decision (L2): calves under 8 weeks allowed "pero confirmado por el veterinario ante un cuadro de advertencia."
  "Dentro de la seccion de "Aplicar tratamiento" se debe poder elegir los tratamientos precargados de CLINICA o si se ingresa un tratamiento nuevo que se cargue directamente en la seccion de CLINICA."
  Decision (L2): "Si el tratamiento no estaba previamente cargado en la clinica entonces se le provee al veterinario la oportunidad de dejarlo registrado [...] Entonces se aplica el tratamiento a cada ternero que haya sido seleccionado y se pregunta si desea guardar el protocolo nuevo en la clinica."
  "En esta sección tambien se tapa la parte final de la página por el menu de abajo."

S11 — Burger menu. "El burger menu se va de Mobile y tablet y solo queda el menu del bottom."

S12 — Guachera pharmacy pagination. "La lista del stock guachera debe ser paginada solo mostrando 5 elementos por página. Lo mismo para los ultimos movimientos."

S13 — Docs. "actualiza la documentacion nuestra cuando termines" (docs/mapa-del-proyecto.html, docs/arquitectura-por-areas.md as applicable).

## Tasks
Route for all: inline (no Writer trigger: units share GuacheraVetPanel/GuacheraOverview; no parallel reason).
- [x] T1 · S11 · inline — vet layout: no burger menu below desktop; bottom nav (with "Más") is the only menu. · `49eee41c`
- [x] T2 · S2 S3 S5 S6 · inline — overview: drop weaned cards; milk order cards + temperature at the end; ready-to-transfer 5 per page; remove Leche section. · `6072aa4f`
- [x] T3 · S4 S7 · inline — today's treatments: preview of 2 with internal scroll, 32px mono number + dose; full list lives inside Clínica. · `6072aa4f`
- [x] T4 · S1 · inline — distribution cards open a zone screen with today's treatments (Jaulas, Recibidor by stage; Transición = hembra pens; "Corrales machos" = macho pens). · `6072aa4f`
- [x] T5 · S6 · inline — feeding delay as an animal event (Agregar evento). · `8f7a5dfa`
- [x] T6 · S8 S9 · inline — pens: bottom-nav overlap on mobile; add calf by number search. · `f29380b4`
- [x] T7 · S10 · inline — pen "Aplicar evento": tratamiento (protocol or new → per calf, offer to save protocol), atraso, egresar (under 8 weeks with warning; server override). Risk: item 3 (exit rule). · server `4253b6bf`, client `f29380b4`
- [x] T8 · S12 · inline — guachera pharmacy: stock and movements 5 per page. · `af821955`
- [x] T9 · S13 · inline — docs (mapa-del-proyecto.html, arquitectura-por-areas.md). · docs commit

## Log
- L1 (2026-12-21): user request = docs/cosas-que-agregar.md (quoted in S1–S12).
- L2 (2026-12-21): "1. El evento "atrasar" debe estar disponible tambien para ser aplicado a cada corral. 2. Si, pero confirmado por el veterinario ante un cuadro de advertencia. 3. Fijalo en 12 entonces. 4. Corral debe mostrar todos los corrales de la guachera tanto de machos como de hembras. Si el tratamiento no estaba previamente cargado en la clinica entonces se le provee al veterinario la oportunidad de dejarlo registrado algo asi como guardar el tratamiento. Supongamos que en clinica solo hay protocolo para neumonia y diarrea y el veterinario a un corrar le aplica un protocolo contra pulgas o algo así entonces ese nuevo protocolo pasa a ser parte de la clinica si el lo desea. Entonces se aplica el tratamiento a cada ternero que haya sido seleccionado y se pregunta si desea guardar el protocolo nuevo en la clinica."
- L3 (2026-12-21): "4. Perdon, cambiemos el nombre para no confundirnos, corral son corrales de machos y transicion corrales de hembras. Entonces el boton corrales pasa a llamarse corrales machos y filtra solo corrales de machos y transicion solo filtra corrales de hembras. Arranca como feature nueva en una rama propia y actualiza la documentacion nuestra cuando termines"
- L4: T1 — desktop tier is ≥1280px but the bottom nav hid at lg (1024): bottom nav now shows below 1280 so 1024–1279 is not left without menus. Browser: mobile/tablet no burger + bottom nav; desktop sidebar only.
- L5: T2–T4 — zone counts: Jaulas/Recibidor by stage, Transición/Corrales machos by pen membership (so the card number matches its screen). Browser (390px): zones Jaulas/Transición/Recibidor/Corrales machos; today card 2 visible, 18 scroll inside; milk cards + temperature last; Clínica shows today's list. Transfer queue had 2 calves (no pager at 5/page; unit-tested).
- L6: T5 — browser: desktop menu shows «Atraso de alimentación»; 0518 set to 3 weeks → PUT 200, milk 161 → 162 L per toma; reset to 0 → 161. Males' delay feeds the pen's average week, so one male may not move liters.
- L7: committed vite.config.8081.ts by mistake in the T2–T4 commit; amended out before anything was shared (commit 6072aa4f).
- L8: T6 — root cause of the hidden pens content: VetLayout `main` had `py-4`, which overrode the bottom-nav offset class. Now its bottom padding is nav height + safe area + 16px. Browser: content bottom 767 vs nav top 783. Add calf: CalfLookup over `assignableCalves` (same candidates as the old select).
- L9: T7 — server: RED 409 → GREEN; GuacheraGroupEventsIntegrationTest 11/11, full suite 231/231. Browser (390px, Corral 1): new treatment «Pulgas» → 2 POST /treatments 201, offer to save → stored in Clínica; delay 2 weeks → 2 PUT 200, reset to 0; exit of 0063 (under 8 weeks) → warning, confirmUnderAge=true → 201, timeline "Egreso a transición antes de las 8 semanas, confirmado por el veterinario". Found while verifying: the saved protocol was lost because the panel closed before the hook's storage effect ran; `saveProtocolo` now writes storage at once (tests added). A stale java on 8081 answered the first exit with 409; restarted.
- L10: T8 — `AreaStockPanel` takes `pageSize`; only Guachera passes 5, other areas keep all stock + last 10 movements. Browser (seeded 8 products, 12 movements in browser storage): "Mostrando 1–5 de 8", "Mostrando 1–5 de 12", page 2 starts at the 7th newest.
- L11: client suite 315/315, vite build OK. Dev DB residue: «Pulgas» treatments on Corral 1 calves; 0063 exited early (EGRESADO_TRANSICION); browser-only «Pulgas» protocol and seeded pharmacy rows in the test browser's storage.
