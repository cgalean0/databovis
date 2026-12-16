import { useClinicalLocalStore } from "../../guachera/hooks/useClinicalLocalStore";
import ProtocolosManager from "../components/ProtocolosManager";

export default function ClinicaView() {
  const store = useClinicalLocalStore();

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div>
        <h2 className="font-serif text-xl text-foreground">Clínica</h2>
        <p className="text-xs text-muted-foreground mt-0.5 font-mono">
          Protocolos terapéuticos disponibles para los animales de Guachera.
        </p>
      </div>

      <ProtocolosManager
        protocolos={store.protocolos}
        onSave={store.upsertProtocolo}
        onDelete={store.deleteProtocolo}
      />
    </div>
  );
}
