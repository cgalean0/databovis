package com.databovis.gbovi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class GboviApplication {

	public static void main(String[] args) {
		SpringApplication.run(GboviApplication.class, args);
	}

}
