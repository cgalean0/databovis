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

    @ArchTest
    static final ArchRule preparto_internal_must_not_leak_outside_preparto =
            noClasses()
                    .that().resideOutsideOfPackage("..preparto..")
                    .should().dependOnClassesThat().resideInAPackage("..preparto.internal..");

    @ArchTest
    static final ArchRule guachera_internal_must_not_leak_outside_guachera =
            noClasses()
                    .that().resideOutsideOfPackage("..guachera..")
                    .should().dependOnClassesThat().resideInAPackage("..guachera.internal..");

    @ArchTest
    static final ArchRule preparto_must_not_depend_on_guachera =
            noClasses()
                    .that().resideInAPackage("..preparto..")
                    .should().dependOnClassesThat().resideInAPackage("..guachera..");

    @ArchTest
    static final ArchRule guachera_may_only_use_the_public_package_of_preparto =
            noClasses()
                    .that().resideInAPackage("..guachera..")
                    .should().dependOnClassesThat().resideInAPackage("..preparto.internal..");

    @ArchTest
    static final ArchRule recria_internal_must_not_leak_outside_recria =
            noClasses()
                    .that().resideOutsideOfPackage("..recria..")
                    .should().dependOnClassesThat().resideInAPackage("..recria.internal..");

    @ArchTest
    static final ArchRule preparto_and_guachera_must_not_depend_on_recria =
            noClasses()
                    .that().resideInAnyPackage("..preparto..", "..guachera..")
                    .should().dependOnClassesThat().resideInAPackage("..recria..");

    @ArchTest
    static final ArchRule animals_and_users_must_not_depend_on_recria =
            noClasses()
                    .that().resideInAnyPackage("..animals..", "..users..")
                    .should().dependOnClassesThat().resideInAPackage("..recria..");

    @ArchTest
    static final ArchRule recria_may_only_use_public_packages_of_other_areas =
            noClasses()
                    .that().resideInAPackage("..recria..")
                    .should().dependOnClassesThat().resideInAnyPackage("..preparto..", "..guachera.internal..",
                            "..animals.internal..", "..users.internal..", "..inventory..");

    @ArchTest
    static final ArchRule alerts_internal_must_not_leak_outside_alerts =
            noClasses()
                    .that().resideOutsideOfPackage("..alerts..")
                    .should().dependOnClassesThat().resideInAPackage("..alerts.internal..");

    @ArchTest
    static final ArchRule other_areas_must_not_depend_on_alerts =
            noClasses()
                    .that().resideInAnyPackage("..preparto..", "..guachera..", "..recria..", "..animals..", "..users..")
                    .should().dependOnClassesThat().resideInAPackage("..alerts..");

    @ArchTest
    static final ArchRule alerts_may_only_use_public_packages_of_other_areas =
            noClasses()
                    .that().resideInAPackage("..alerts..")
                    .should().dependOnClassesThat().resideInAnyPackage("..preparto..", "..guachera..", "..recria..",
                            "..animals.internal..", "..users.internal..", "..inventory..");

    @ArchTest
    static final ArchRule treatments_internal_must_not_leak_outside_treatments =
            noClasses()
                    .that().resideOutsideOfPackage("..treatments..")
                    .should().dependOnClassesThat().resideInAPackage("..treatments.internal..");

    @ArchTest
    static final ArchRule other_areas_must_not_depend_on_treatments =
            noClasses()
                    .that().resideInAnyPackage("..preparto..", "..guachera..", "..recria..", "..animals..", "..users..",
                            "..alerts..", "..inventory..")
                    .should().dependOnClassesThat().resideInAPackage("..treatments..");

    @ArchTest
    static final ArchRule treatments_may_only_use_public_packages_of_other_areas =
            noClasses()
                    .that().resideInAPackage("..treatments..")
                    .should().dependOnClassesThat().resideInAnyPackage("..preparto..", "..guachera..", "..recria..",
                            "..alerts..", "..animals.internal..", "..users.internal..", "..inventory..");
}
