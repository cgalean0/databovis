package com.databovis.gbovi.inventory;

import org.springframework.stereotype.Component;

import com.databovis.gbovi.inventory.internal.enums.MovementType;
import com.databovis.gbovi.inventory.internal.service.ProductService;

/**
 * Default {@link InventoryPort} implementation. It is the only place where the
 * public inventory facade is allowed to reach into the feature internals, keeping
 * other features decoupled from the inventory domain.
 */
@Component
public class InventoryPortAdapter implements InventoryPort {

    private final ProductService productService;

    public InventoryPortAdapter(ProductService productService) {
        this.productService = productService;
    }

    @Override
    public void deductStock(DescuentoStockRequest request) {
        productService.updateStock(
                request.productId(),
                request.cantidad(),
                MovementType.SALIDA,
                request.motivo());
    }
}
