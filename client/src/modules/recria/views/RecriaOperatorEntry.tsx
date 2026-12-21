import { useState } from "react";
import RoleSwitcher from "../../../app/components/RoleSwitcher";
import type { Usuario } from "../../../types";
import { PeonAlertsSection } from "../../alertas";
import AnimalsSection from "../components/AnimalsSection";
import LiveMessage from "../components/LiveMessage";
import ReadingsSection from "../components/ReadingsSection";
import { usePens } from "../hooks/usePens";
import { useRecriaArea } from "../hooks/useRecriaArea";

interface RecriaOperatorEntryProps {
  currentUser: Usuario;
  onSwitchUser: (email: string) => void;
}

/** Recría operator entry (R-12): sees the animals, records weighings and feed-bunk readings; nothing else. */
export default function RecriaOperatorEntry({ currentUser, onSwitchUser }: RecriaOperatorEntryProps) {
  const area = useRecriaArea();
  const pens = usePens();
  const [message, setMessage] = useState<string | null>(null);

  async function handleWeighed(text: string) {
    await area.refresh();
    setMessage(text);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans">
      <RoleSwitcher onChange={onSwitchUser} />
      <header className="bg-[#223314] px-4 py-4 text-[#f3efe4] sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-0.5">
          <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">Recría · Operario</p>
          <h1 className="font-serif text-xl text-balance">Pesajes y comederos de recría</h1>
          <p className="text-sm text-white/70">{currentUser.nombre}</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
        <LiveMessage message={message} />
        <AnimalsSection
          animals={area.animals}
          loading={area.loading}
          error={area.error}
          performedBy={currentUser.email}
          onWeighed={handleWeighed}
        />
        <div className="mt-8">
          <PeonAlertsSection area="RECRIA" email={currentUser.email} />
        </div>
        <ReadingsSection
          pens={pens.pens}
          loading={pens.loading}
          error={pens.error}
          performedBy={currentUser.email}
          onSaved={async (text) => {
            await pens.refresh();
            setMessage(text);
          }}
        />
      </main>
    </div>
  );
}
