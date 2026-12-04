package com.databovis.gbovi.inventory.internal.exceptions;

public class InsufficientStockException extends RuntimeException{

    public InsufficientStockException(String message) {
        super(message);
    }
    
}
