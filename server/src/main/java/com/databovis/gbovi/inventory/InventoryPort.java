package com.databovis.gbovi.inventory;

/**
 * Public inventory facade. Other features depend on this contract only, never
 * on the inventory internals.
 */
public interface InventoryPort {

	void deductStock(DescuentoStockRequest request);

}
