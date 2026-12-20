import { Construction } from "lucide-react";
import RoleSwitcher from "../components/RoleSwitcher";
import { AREA_LABELS, ROLE_LABELS } from "../../modules/usuarios";
import type { Usuario } from "../../types";

interface PendingAreaViewProps {
  currentUser: Usuario;
  onSwitchUser: (email: string) => void;
}

/**
 * Landing for users whose area module is not built yet (spec 020: guachera
 * operators, whose actions are not specified yet). Keeps the switcher so the demo can move on.
 */
export default function PendingAreaView({ currentUser, onSwitchUser }: PendingAreaViewProps) {
  const areas = currentUser.areas.map((a) => AREA_LABELS[a]).join(", ");
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans">
      <RoleSwitcher onChange={onSwitchUser} />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <Construction aria-hidden="true" className="text-muted-foreground" size={40} />
        <h1 className="font-serif text-2xl text-foreground">Módulo de {areas} en preparación</h1>
        <p className="text-sm text-muted-foreground">
          {currentUser.nombre} ({ROLE_LABELS[currentUser.rol]}) trabaja en {areas}. El módulo de esta área se
          incorpora en una próxima entrega.
        </p>
      </main>
    </div>
  );
}
