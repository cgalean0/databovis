import RoleSwitcher from "../../../app/components/RoleSwitcher";
import type { Usuario } from "../../../types";
import PeonAlertsSection from "./PeonAlertsSection";

interface GuacheraPeonEntryProps {
  currentUser: Usuario;
  onSwitchUser: (email: string) => void;
}

/** Guachera peón screen (S5): their only action is warning the vet about a sick calf. */
export default function GuacheraPeonEntry({ currentUser, onSwitchUser }: GuacheraPeonEntryProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans">
      <RoleSwitcher onChange={onSwitchUser} />
      <header className="bg-[#223314] px-4 py-4 text-[#f3efe4] sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-0.5">
          <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">Guachera · Peón</p>
          <h1 className="font-serif text-xl text-balance">Alertas de terneros enfermos</h1>
          <p className="text-sm text-white/70">{currentUser.nombre}</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
        <PeonAlertsSection area="GUACHERA" email={currentUser.email} />
      </main>
    </div>
  );
}
