# Guachera: passive immunity record per calf + vet dashboard (feature 027)
Objective: the guachera vet records each calf's serum Brix (24-48 h of life) next to the colostrum Brix from preparto, and opens a dashboard with immunity, deaths, successful weanings, top death causes and top diseases. Branch: `feature/new-meditions-for-guachera-calf`.
Delivery: ask-on-risk. Test runners: client `cd client && node --test <*.test.ts>` + `npm run build`; server `cd server && ./mvnw -q test` (surefire XML summary).

## Specs
- S1 Immunity event per calf: "En guachera, por cada tenero quiero agregar un evento el cual sea permita registrar y visualizar la inmunidad del ternero con la medicion de la refractometría. La cual se calcula de la siguiente manera: la evaluación de la calidad del calostro antes de suministrarlo y la medición de proteínas séricas en sangre del ternero entre las 24 y 48 horas de vida para verificar la transferencia de inmunidad pasiva."
  - Scale: "Brix % en 4 niveles (Recomendado)": Excelente ≥9.4, Buena 8.9–9.3, Regular 8.1–8.8, Mala <8.1 (serum Brix %).
  - Colostrum: "Reusar el de preparto (Recomendado)": the event shows the colostrum Brix the partero recorded at birth; the vet only enters the serum Brix.
  - Assumptions (marked): one immunity record per calf, re-recording replaces it (same pattern as feeding delays); only the guachera vet records it (`GuacheraAccess.requireVet`), calf must be EN_GUACHERA; a measurement outside 24-48 h of life is accepted but shown as "fuera de ventana".
- S2 Dashboard: "agregar una vista nueva de visualización con un botón en la pantalla general del veterinario de guachera donde se pueda ver el estado completo de su guachera con respecto a la inmunidad de sus terneros, muertes mensuales/anuales y crianzas exitosas o desleches exitosos. Además de un resumen de las muertes más comunes, las enfermedades más repetidas, etc."
  - Success: "Solo egreso de guachera": successful weaning = calf that left guachera alive (exitedAt set, not MUERTO).
  - Diseases: "Agregar el motivo libre pero agrupando todo lo referido a un mismo sintoma, es decir, diarrea y diarrea leve en diarrea": guachera treatment reasons grouped by symptom keyword.

## Tasks
| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 Server: immunity record table, PUT/GET endpoints, vet guard | S1 | inline | pending | — |
| T2 Client: immunity domain (levels, window), API, record + show in calf detail | S1 | inline | pending | — |
| T3 Client: dashboard section + button (immunity, deaths month/year, weanings, death causes, diseases by symptom) | S2 | inline | pending | — |

## Log
- L1 (2026-12-22) User: "En guachera, por cada tenero quiero agregar un evento el cual sea permita registrar y visualizar la inmunidad del ternero con la medicion de la refractometría. La cual se calcula de la siguiente manera: la evaluación de la calidad del calostro antes de suministrarlo y la medición de proteínas séricas en sangre del ternero entre las 24 y 48 horas de vida para verificar la transferencia de inmunidad pasiva. Sin embargo a su vez también quiero agregar una vista nueva de visualización con un botón  en la pantalla general del veterinario de guachera donde se pueda ver el estado completo de su guachera con respecto a la inmunidad de sus terneros, muertes mensuales/anuales y crianzas exitosas o desleches exitosos. Además de un resumen de las muertes más comunes, las enfermedades más repetidas, etc."
- L2 Answers: "Brix % en 4 niveles (Recomendado)"; "Reusar el de preparto (Recomendado)"; "Solo egreso de guachera"; "Agregar el motivo libre pero agrupando todo lo referido a un mismo sintoma, es decir, diarrea y diarrea leve en diarrea".
- L3 Exploration: template = guachera feeding delay (V13, GuacheraFeedingService/Controller, GuacheraMilkIntegrationTest, milkApi.ts). Next migration V16. Metrics today are client-side in `client/src/utils/adminMetrics.ts`; treatments listed by `GET /api/v1/treatments?area=GUACHERA` with free-text `reason`. Vet panel sections in `GuacheraVetPanel.tsx`.
