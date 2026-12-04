package com.databovis.gbovi.inventory.internal.dtos;

public record AlertDTO(
        Long id,
        String name,
        String sku,
        Integer amount,
        Integer stockMin,
        Integer deficit) {
}