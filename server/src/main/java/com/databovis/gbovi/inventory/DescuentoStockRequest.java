package com.databovis.gbovi.inventory;

/**
 * Request payload for {@link InventoryPort#deductStock(DescuentoStockRequest)}.
 */
public record DescuentoStockRequest(Long productId, Integer cantidad, String motivo) {
}
