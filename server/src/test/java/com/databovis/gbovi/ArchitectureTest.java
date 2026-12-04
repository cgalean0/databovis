package com.databovis.gbovi;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

/**
 * Enforces the inventory facade boundary: code outside the {@code inventory}
 * feature must never reference the feature's {@code internal} packages. Other
 * features may depend only on the public {@code inventory} contract
 * ({@code InventoryPort} / {@code DescuentoStockRequest}).
 */
@AnalyzeClasses(packages = "com.databovis.gbovi")
class ArchitectureTest {

    @ArchTest
    static final ArchRule inventory_internal_must_not_leak_outside_inventory =
            noClasses()
                    .that().resideOutsideOfPackage("..inventory..")
                    .should().dependOnClassesThat().resideInAPackage("..inventory.internal..");
}
