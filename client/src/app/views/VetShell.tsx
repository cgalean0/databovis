import { useState } from "react";
import type { Usuario } from "../../types";
import { AREA_LABELS, vetAreasOf, type AreaCode } from "../../modules/usuarios";
import { GuacheraVetPanel } from "../../modules/guachera";
import { PrePartoVetPanel } from "../../modules/preparto";
import { RecriaVetPanel } from "../../modules/recria";
import AreaSelector from "../components/AreaSelector";

interface VetShellProps {
  currentUser: Usuario;
  onSwitchUser: (email: string) => void;
}

/**
 * Vet entry (R-04): the vet sees only the areas assigned to them that have a
 * module. With several areas an area selector switches between their panels.
 */
export default function VetShell({ currentUser, onSwitchUser }: VetShellProps) {
  const areas = vetAreasOf(currentUser);
  const [picked, setPicked] = useState<AreaCode | null>(null);
  const area = picked && areas.includes(picked) ? picked : areas[0];

  const areaSelector =
    areas.length > 1 ? (
      <AreaSelector
        options={areas.map((a) => ({ id: a, label: AREA_LABELS[a] }))}
        value={area}
        onChange={setPicked}
      />
    ) : undefined;

  // Remount per area and user so each panel starts with its own fresh state.
  const key = `${currentUser.email}:${area}`;
  if (area === "PREPARTO") {
    return (
      <PrePartoVetPanel key={key} currentUser={currentUser} onSwitchUser={onSwitchUser} areaSelector={areaSelector} />
    );
  }
  if (area === "RECRIA") {
    return (
      <RecriaVetPanel key={key} currentUser={currentUser} onSwitchUser={onSwitchUser} areaSelector={areaSelector} />
    );
  }
  return (
    <GuacheraVetPanel key={key} currentUser={currentUser} onSwitchUser={onSwitchUser} areaSelector={areaSelector} />
  );
}
