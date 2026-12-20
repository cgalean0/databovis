package com.databovis.gbovi;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

/**
 * Enforces feature facade boundaries: code outside a feature must never
 * reference that feature's {@code internal} packages, relying only on its
 * public contract.
 */
@AnalyzeClasses(packages = "com.databovis.gbovi")
class ArchitectureTest {

    @ArchTest
    static final ArchRule inventory_internal_must_not_leak_outside_inventory =
            noClasses()
                    .that().resideOutsideOfPackage("..inventory..")
                    .should().dependOnClassesThat().resideInAPackage("..inventory.internal..");

    @ArchTest
    static final ArchRule animals_internal_must_not_leak_outside_animals =
            noClasses()
                    .that().resideOutsideOfPackage("..animals..")
                    .should().dependOnClassesThat().resideInAPackage("..animals.internal..");

    @ArchTest
    static final ArchRule users_internal_must_not_leak_outside_users =
            noClasses()
                    .that().resideOutsideOfPackage("..users..")
                    .should().dependOnClassesThat().resideInAPackage("..users.internal..");
}
