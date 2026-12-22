// Escenario de referencia, en ARS. No representa compras ni consumos del establecimiento.
// Son los precios iniciales de la configuración de costos (025); el cálculo usa esa configuración (026, D-12).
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
