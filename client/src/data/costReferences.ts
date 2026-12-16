import type { Tarifas } from "../utils/productionCosts.ts";

// Escenario de referencia, en ARS. No representa compras ni consumos del establecimiento.
export const referencias = {
  consulta: "2026-12-15",
  leche: {
    litrosDia: 6,
    fuenteConsumo: "https://congreso48aapa.unca.edu.ar/upload/48CongresoPosterBienestarAnimalyEtologia.pdf",
    // Precio al productor: costo de oportunidad de la leche comercializable.
    precioLitro: 559.41,
    periodoPrecio: "2026-11",
    fuentePrecio: "https://ocla.org.ar/noticias/37981946-variabilidad-de-precios-siglea-noviembre-2026",
  },
  iniciador: {
    // Tabla 2, leche íntegra, semanas 1 a 8. Materia seca según métodos del ensayo.
    gramosSecosPorSemana: [125, 451, 794, 1254, 1940, 2342, 3216, 4209],
    fraccionSeca: 0.87,
    fuenteConsumo: "https://doi.org/10.53588/alpa.340103",
    kgBolsa: 25,
    precioBolsa: 16_900,
    fuentePrecio: "https://elgalpon.ar/product-category/alimento-balanceado/bovinos/",
  },
} as const;

const { leche, iniciador } = referencias;
const gramosSecos = iniciador.gramosSecosPorSemana.reduce((suma, gramos) => suma + gramos, 0);
const dias = iniciador.gramosSecosPorSemana.length * 7;
const kgPorDia = gramosSecos / 1000 / iniciador.fraccionSeca / dias;

// Solo leche e iniciador. No incluye sanidad, otros alimentos ni Preparto.
export const subtotalDiarioGuachera =
  leche.litrosDia * leche.precioLitro + kgPorDia * (iniciador.precioBolsa / iniciador.kgBolsa);

// La ausencia de precios verificados no equivale a un costo cero.
export const tarifasCompletas: Tarifas | null = null;
