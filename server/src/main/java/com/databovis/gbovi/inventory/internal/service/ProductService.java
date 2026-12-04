package com.databovis.gbovi.inventory.internal.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;

import com.databovis.gbovi.inventory.internal.dtos.AlertDTO;
import com.databovis.gbovi.inventory.internal.dtos.ProductCreationDTO;
import com.databovis.gbovi.inventory.internal.dtos.ProductDTO;
import com.databovis.gbovi.inventory.internal.dtos.ProductUpdateDTO;
import com.databovis.gbovi.inventory.internal.dtos.StockDTO;
import com.databovis.gbovi.inventory.internal.enums.MovementType;

public interface ProductService {
    ProductDTO createProduct(ProductCreationDTO product);
    Page<ProductDTO> getProducts(Pageable pageable);
    ProductDTO getProductById(Long id);
    ProductDTO getProductBySku(String sku);
    ProductDTO updateProduct(Long id, ProductUpdateDTO product);
    void deleteProduct(Long id);
    ProductDTO updateStock(Long id, Integer quantity, MovementType movementType, String reason);

    // Stock managment
    ProductDTO increaseStock(Long id, StockDTO entrance);
    ProductDTO decreaseStock(Long id, StockDTO exit);

    // Searching and filters
    Page<ProductDTO> searchByName(String name, Pageable pageable);

    Page<ProductDTO> filterByRange(BigDecimal min, BigDecimal max, Pageable pageable);

    // Alerts of stocks
    List<AlertDTO> getLowStockAlerts();
}
