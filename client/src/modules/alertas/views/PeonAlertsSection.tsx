import { useState } from "react";
import LiveMessage from "../components/LiveMessage";
import AlertForm from "../components/AlertForm";
import MyAlertsList from "../components/MyAlertsList";
import type { AlertArea } from "../domain/types.ts";
import { useAlertCalves } from "../hooks/useAlertCalves.ts";
import { useMyAlerts } from "../hooks/useMyAlerts.ts";

interface PeonAlertsSectionProps {
  area: AlertArea;
  /** Email of the current user; sent as `performedBy` and used to list "Mis alertas". */
  email: string;
  /** False when the area raises alerts from the calf's own screen (recría): only "Mis alertas" stays. */
  showForm?: boolean;
}

/** "Avisar ternero enfermo" + "Mis alertas" for the field staff of an area (S1, S2, S5). */
export default function PeonAlertsSection({ area, email, showForm = true }: PeonAlertsSectionProps) {
  const calves = useAlertCalves(area);
  const mine = useMyAlerts(email);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <section aria-labelledby="peon-alerts-title" className="space-y-4">
      <LiveMessage message={message} />
      <div className={showForm ? "grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : ""}>
        {showForm ? (
        <div>
          <h2 id="peon-alerts-title" className="mb-3 font-serif text-xl text-foreground">
            Avisar ternero enfermo
          </h2>
          <AlertForm
            calves={calves.calves}
            loading={calves.loading}
            loadError={calves.error}
            performedBy={email}
            onSaved={async (text) => {
              await mine.refresh();
              setMessage(text);
            }}
          />
        </div>
        ) : null}
        <div>
          <h2 id={showForm ? undefined : "peon-alerts-title"} className="mb-3 font-serif text-xl text-foreground">Mis alertas</h2>
          <MyAlertsList
            alerts={mine.alerts}
            loading={mine.loading}
            loaded={mine.loaded}
            error={mine.error}
            onRetry={mine.refresh}
          />
        </div>
      </div>
    </section>
  );
}
