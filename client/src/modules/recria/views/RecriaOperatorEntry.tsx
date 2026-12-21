import { useState } from "react";
import RoleSwitcher from "../../../app/components/RoleSwitcher";
import type { Usuario } from "../../../types";
import { AlertForm, PeonAlertsSection } from "../../alertas";
import CalfLookup from "../../../components/ui/CalfLookup";
import RecriaAnimalDetail from "../components/RecriaAnimalDetail";
import LiveMessage from "../components/LiveMessage";
import ReadingsSection from "../components/ReadingsSection";
import { usePens } from "../hooks/usePens";
import { useRecriaArea } from "../hooks/useRecriaArea";

interface RecriaOperatorEntryProps {
  currentUser: Usuario;
  onSwitchUser: (email: string) => void;
}

/**
 * Recría operator entry (R-12). The dashboard only finds a calf (last digits of its
 * caravana, spec 023 S7) and records feed-bunk readings; tapping the found
 * calf opens its own screen, where the peón weighs it or alerts the vet.
 */
export default function RecriaOperatorEntry({ currentUser, onSwitchUser }: RecriaOperatorEntryProps) {
  const area = useRecriaArea();
  const pens = usePens();
  const [message, setMessage] = useState<string | null>(null);
  const [calfId, setCalfId] = useState("");
  const [lookupKey, setLookupKey] = useState(0);
  // Derived in render: a calf that left recría simply stops matching.
  const selected = area.animals.find((calf) => calf.id === calfId) ?? null;

  function backToSearch() {
    setCalfId("");
    setLookupKey((key) => key + 1);
    window.scrollTo({ top: 0 });
  }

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
          <h1 className="font-serif text-xl text-balance">Terneros y comederos de recría</h1>
          <p className="text-sm text-white/70">{currentUser.nombre}</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
        <LiveMessage message={message} />
        {selected ? (
          <RecriaAnimalDetail
            key={selected.id}
            calf={selected}
            performedBy={currentUser.email}
            onWeighed={handleWeighed}
            onBack={backToSearch}
            standalone
            backLabel="Buscar otro ternero"
          >
            <AlertForm
              title="Avisar al veterinario"
              calves={[]}
              loading={false}
              loadError={null}
              performedBy={currentUser.email}
              fixedCalfId={selected.id}
              onSaved={(text) => setMessage(text)}
            />
          </RecriaAnimalDetail>
        ) : (
          <>
            <section aria-labelledby="operator-search-title" className="space-y-4">
              <h2 id="operator-search-title" className="font-serif text-xl text-foreground">
                Buscar un ternero
              </h2>
              {area.error ? (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {area.error}
                </p>
              ) : null}
              <div className="rounded-xl border border-border bg-card p-4">
                <CalfLookup
                  key={lookupKey}
                  calves={area.animals}
                  loading={area.loading}
                  selectedId={calfId}
                  onSelect={setCalfId}
                />
              </div>
            </section>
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
            <div className="mt-8">
              <PeonAlertsSection area="RECRIA" email={currentUser.email} showForm={false} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
