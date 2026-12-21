import { referencias } from "../../../../data/costReferences.ts";
import {
  adjustByCpi,
  changeDietPrice,
  changeDrugPrice,
  changeMilkPrice,
  emptyCostSettings,
  type CommandContext,
} from "../domain/rules.ts";
import { GENERIC_DIET_AS_FED_ID, GENERIC_DIET_ID, type Actor, type CostSettings, type DrugEntry, type DrugPresentation, type PriceSource } from "../domain/types.ts";

// Reference values preloaded for the proposal (spec 025, D-07). Sources and
// dates are documented in spec/features/025-admin-configuracion-costos/plan.md,
// "Fuentes del precargado". They are built through the domain commands, so the
// seed is always a state the rules themselves accept, and each value shows up
// as the first entry of the change history.

const CONSULTED_ON = "2026-12-21";
const REASON = "Valor de referencia precargado (investigación del 21/12/2026)";
const SYSTEM: Actor = { id: "sistema", name: "Valores de referencia", role: "ADMIN" };

/**
 * IPC nacional, nivel general, base dic 2016 = 100 (INDEC, Datos Argentina,
 * serie 148.3_INIVELNAL_DICI_M_26), downloaded on 21/12/2026. It starts in
 * January 2024 to cover the oldest adjusted price (May 2024) and any birth
 * since then; October 2026 is the last month published.
 */
const CPI: ReadonlyArray<readonly [string, number]> = [
  ["2024-01", 4261.5324], ["2024-02", 4825.7881], ["2024-03", 5357.0929], ["2024-04", 5830.2271],
  ["2024-05", 6073.7165], ["2024-06", 6351.7145], ["2024-07", 6607.7479], ["2024-08", 6883.4412],
  ["2024-09", 7122.2421], ["2024-10", 7313.9542], ["2024-11", 7491.4314], ["2024-12", 7694.0075],
  ["2025-01", 7864.1257], ["2025-02", 8052.9927], ["2025-03", 8353.3158], ["2025-04", 8585.6078],
  ["2025-05", 8714.4871], ["2025-06", 8855.5681], ["2025-07", 9023.973], ["2025-08", 9193.2441],
  ["2025-09", 9384.0922], ["2025-10", 9603.8623], ["2025-11", 9841.3581], ["2025-12", 10121.3715],
  ["2026-01", 10413.0309], ["2026-02", 10714.6255], ["2026-03", 11077.0608], ["2026-04", 11363.0904],
  ["2026-05", 11607.3937], ["2026-06", 11826.4103], ["2026-07", 12076.3937], ["2026-08", 12276.766],
  ["2026-09", 12514.1508], ["2026-10", 12785.9321],
];
const LAST_CPI_MONTH = "2026-10";

interface DrugSeed {
  id: string;
  name: string;
  /** Together with the name, covers the Pre-parto `Drug` enum (NIKETAMIDA, DEXA, METACAM, BISOLVON, ATB). */
  aliases: string[];
  price?: { presentation: DrugPresentation; source: Omit<PriceSource, "consultedOn"> };
}

const cpiSeries = CPI.map(([month, value]) => ({ month, value }));

/** D-10: an old price brought to the last CPI month, rounded to cents. */
function updated(price: number, month: string): { price: number; cpiAdjusted: PriceSource["cpiAdjusted"] } {
  const value = adjustByCpi(price, month, LAST_CPI_MONTH, cpiSeries);
  if (value === null) throw new Error(`Seed: no CPI for ${month}`);
  return { price: Math.round(value * 100) / 100, cpiAdjusted: { originalPrice: price, originalMonth: month, toMonth: LAST_CPI_MONTH } };
}

const toltrazuril = updated(16_400, "2026-05");
const genericDiet = updated(170, "2024-05"); // $170.000 per tonne of dry matter = $170 per kg
/** D-13: dry matter share of a typical recría ration (corn silage, concentrate and hay). */
const RATION_DRY_MATTER = 0.5;
// From the unrounded dry matter price, so the cents do not drift.
const genericDietAsFed = Math.round((adjustByCpi(170, "2024-05", LAST_CPI_MONTH, cpiSeries) as number) * RATION_DRY_MATTER * 100) / 100;

const DRUGS: DrugSeed[] = [
  { id: "florfenicol", name: "Florfenicol 30 %", aliases: ["Florfenicol", "Florfenicol 300", "Nuflor"],
    price: { presentation: { amount: 100, unit: "ml", price: 22_706 }, source: { label: "La San Martín", url: "https://lasanmartin.com/producto/florfenicol-300-100-ml/" } } },
  { id: "oxitetraciclina", name: "Oxitetraciclina LA 20 %", aliases: ["Oxitetraciclina", "Oxitetraciclina LA"],
    price: { presentation: { amount: 250, unit: "ml", price: 80_074 }, source: { label: "Veterinaria Online", url: "https://veterinariaonline.com.ar/producto/oxitetraciclina-l-a-elanco/" } } },
  { id: "flunixin", name: "Flunixin meglumina", aliases: ["Flunixin"],
    price: { presentation: { amount: 50, unit: "ml", price: 9_821 }, source: { label: "Campo y Ciudad", url: "https://campociudad.com.ar/productos/antiinflamatorio-flunixin-x-50-cc-ganafort-nf5q3/", note: "Sin stock al consultar" } } },
  { id: "bromhexina", name: "Bromhexina", aliases: ["BISOLVON", "Bromhexina inyectable"],
    price: { presentation: { amount: 100, unit: "ml", price: 23_657.92 }, source: { label: "Agro-Veterinaria", url: "https://agro-veterinaria.com.ar/producto/bromhexina-inyectable-x-100-ml/" } } },
  { id: "dexametasona", name: "Dexametasona", aliases: ["DEXA"],
    price: { presentation: { amount: 100, unit: "ml", price: 24_746 }, source: { label: "Campo y Ciudad", url: "https://campociudad.com.ar/productos/dexametasona-i-a-x-100-ml-vetue-vfmsx/" } } },
  { id: "ivermectina", name: "Ivermectina 1 %", aliases: ["Ivermectina"],
    price: { presentation: { amount: 500, unit: "ml", price: 22_202 }, source: { label: "Cibercampo", url: "https://www.cibercampo.com.ar/c/veterinaria/132" } } },
  { id: "toltrazuril", name: "Toltrazuril 5 %", aliases: ["Toltrazuril"],
    price: { presentation: { amount: 10, unit: "ml", price: toltrazuril.price }, source: { label: "Vetmasagro", url: "https://vetmasagro.com/tienda/tolzucox-susp-5-jga-x10ml/", note: "Página de hace unos 229 días", cpiAdjusted: toltrazuril.cpiAdjusted } } },
  // Priced per ml: the 250 ml bottle holds 50 bovine doses of 5 ml, and doses are written in ml.
  { id: "vacuna-clostridial", name: "Vacuna clostridial polivalente", aliases: ["Vacuna clostridial"],
    price: { presentation: { amount: 250, unit: "ml", price: 25_458 }, source: { label: "Mundo Veterinario", url: "https://www.mundoveterinario.com.ar/productos/ZOOCLOSTRIVAC-MAX-X-250-ML-50-DS-199", note: "250 ml = 50 dosis bovinas" } } },
  { id: "vitamina-ade", name: "Vitamina ADE", aliases: ["Vitaminas ADE", "Vitamínico ADE"],
    price: { presentation: { amount: 100, unit: "ml", price: 28_874 }, source: { label: "Veterinaria Online", url: "https://veterinariaonline.com.ar/producto/vitaminico-ade/" } } },
  { id: "oxitocina", name: "Oxitocina", aliases: [],
    price: { presentation: { amount: 50, unit: "ml", price: 35_196 }, source: { label: "Campo y Ciudad", url: "https://campociudad.com.ar/productos/oxitocina-x-50ml-over-6ju8g/", note: "Sin stock al consultar" } } },
  // No published price: valued with the average dose cost and flagged (D-03).
  { id: "meloxicam", name: "Meloxicam 2 %", aliases: ["METACAM", "Meloxicam"] },
  { id: "niketamida", name: "Niketamida", aliases: [] },
  { id: "antibiotico", name: "Antibiótico genérico", aliases: ["ATB"] },
  { id: "rehidratacion", name: "Sales de rehidratación oral", aliases: ["Electrolitos", "Rehidratante"] },
];

export function seedCostSettings(): CostSettings {
  let seq = 0;
  const ctx: CommandContext = { now: `${CONSULTED_ON}T12:00:00.000Z`, today: CONSULTED_ON, newId: () => `seed-${++seq}` };
  const drugs: DrugEntry[] = DRUGS.map(({ id, name, aliases }) => ({ id, name, aliases, prices: [] }));

  let state: CostSettings = { ...emptyCostSettings(), drugs, cpi: cpiSeries };
  state = {
    ...state,
    changes: [{
      id: ctx.newId(),
      target: { kind: "cpiSeries", from: CPI[0][0], to: LAST_CPI_MONTH },
      from: null,
      to: null,
      validFrom: `${CPI[0][0]}-01`,
      reason: "Serie oficial del IPC (INDEC, Datos Argentina) precargada",
      actor: { id: SYSTEM.id, name: SYSTEM.name },
      at: ctx.now,
    }],
  };

  const { leche } = referencias;
  state = changeMilkPrice(state, {
    value: leche.precioLitro,
    validFrom: `${leche.periodoPrecio}-01`,
    reason: REASON,
    source: { label: "OCLA / SIGLeA, precio al productor", url: leche.fuentePrecio, consultedOn: referencias.consulta },
  }, SYSTEM, ctx).state;

  for (const drug of DRUGS) {
    if (!drug.price) continue;
    state = changeDrugPrice(state, {
      drugId: drug.id,
      presentation: drug.price.presentation,
      validFrom: CONSULTED_ON,
      reason: REASON,
      source: { ...drug.price.source, consultedOn: CONSULTED_ON },
    }, SYSTEM, ctx).state;
  }

  state = changeDietPrice(state, {
    dietId: GENERIC_DIET_ID,
    dietName: "Genérica, materia seca",
    value: genericDiet.price,
    validFrom: CONSULTED_ON,
    reason: REASON,
    source: {
      label: "De Frente al Campo",
      url: "https://www.defrentealcampo.com.ar/cria-recria-vs-recria-feedlot-quien-da-mas/",
      consultedOn: CONSULTED_ON,
      note: "$170.000 por tonelada de materia seca, de hace unos 949 días. Estimado hasta tener el costo real del cliente",
      cpiAdjusted: genericDiet.cpiAdjusted,
    },
  }, SYSTEM, ctx).state;

  state = changeDietPrice(state, {
    dietId: GENERIC_DIET_AS_FED_ID,
    dietName: "Genérica, tal cual",
    value: genericDietAsFed,
    validFrom: CONSULTED_ON,
    reason: REASON,
    source: {
      label: "De Frente al Campo",
      url: "https://www.defrentealcampo.com.ar/cria-recria-vs-recria-feedlot-quien-da-mas/",
      consultedOn: CONSULTED_ON,
      // No cpiAdjusted: its original $170 is per kg of dry matter, so showing it here would mislead.
      note: "El genérico de materia seca ($357,87/kg, actualizado por IPC) × 50 % de MS, el de una ración de recría típica con silo de maíz, concentrado y heno. Estimado hasta tener el costo real del cliente",
    },
  }, SYSTEM, ctx).state;

  return state;
}
