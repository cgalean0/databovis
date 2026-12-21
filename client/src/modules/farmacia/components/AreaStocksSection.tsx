import { useState } from "react";
import { usePharmacy } from "../hooks/PharmacyProvider";
import { listAreaStock } from "../domain/rules";
import { AREA_LABELS, AREAS, type Area } from "../domain/types";
import AreaStockPanel from "./AreaStockPanel";
import { SegmentedControl } from "./common";

/** Pharmacy oversight of what each area holds. Read only: areas record their own usage. */
export default function AreaStocksSection() {
  const { state } = usePharmacy();
  const [area, setArea] = useState<Area>(AREAS[0]);
  const unitsIn = (a: Area) => (state ? listAreaStock(state, a).reduce((sum, row) => sum + row.quantity, 0) : 0);

  return (
    <div className="space-y-4 max-w-6xl">
      <SegmentedControl
        label="Área"
        value={area}
        options={AREAS.map((a) => ({ id: a, label: AREA_LABELS[a], count: unitsIn(a) }))}
        onChange={setArea}
      />
      <p className="text-xs text-muted-foreground">
        El número junto a cada área es el total de unidades que tiene. Las áreas registran su propio consumo.
      </p>
      <AreaStockPanel area={area} readOnly />
    </div>
  );
}
