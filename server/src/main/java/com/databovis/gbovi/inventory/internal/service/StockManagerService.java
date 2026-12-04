package com.databovis.gbovi.inventory.internal.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.databovis.gbovi.inventory.internal.enums.MovementType;
import com.databovis.gbovi.inventory.internal.model.Product;
import com.databovis.gbovi.inventory.internal.model.StockManager;

public interface StockManagerService {
    void recordMovement(Product product, Integer amount, MovementType movementType, String reason);
    Page<StockManager> getAllHistory(Pageable pageable);
    Page<StockManager> getHistoryByProduct(Long productId, Pageable pageable);
    Page<StockManager> getHistoryByType(MovementType movementType, Pageable pageable);
}
