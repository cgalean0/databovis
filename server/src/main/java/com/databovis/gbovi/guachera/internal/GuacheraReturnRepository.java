package com.databovis.gbovi.guachera.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface GuacheraReturnRepository extends JpaRepository<GuacheraReturn, UUID> {

	List<GuacheraReturn> findAllByOrderByRejectedAtDesc();
}
