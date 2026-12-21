import { useAuth } from "../hooks/useAuth";
import { GuacheraPeonEntry } from "../modules/alertas";
import { AdminEntry } from "../modules/admin";
import { FarmaciaDashboard } from "../modules/farmacia";
import { PrePartoOperatorEntry } from "../modules/preparto";
import { RecriaOperatorEntry } from "../modules/recria";
import PendingAreaView from "./views/PendingAreaView";
import VetShell from "./views/VetShell";

/**
 * Thin shell (spec 020): resolves the current user and view and mounts the
 * entry of the matching area module. Each module owns its own state.
 */
export default function App() {
  const { currentUser, view, setView, switchUser } = useAuth();

  switch (view) {
    case "partero-dashboard":
    case "partero-form":
      return (
        <PrePartoOperatorEntry
          currentUser={currentUser}
          view={view}
          setView={setView}
          onSwitchUser={switchUser}
        />
      );
    case "vet-dashboard":
      return <VetShell currentUser={currentUser} onSwitchUser={switchUser} />;
    case "admin-dashboard":
    case "admin-report":
      return (
        <AdminEntry
          currentUser={currentUser}
          view={view}
          setView={setView}
          onSwitchUser={switchUser}
        />
      );
    case "farmacia-dashboard":
      return <FarmaciaDashboard currentUser={currentUser} onSwitchUser={switchUser} />;
    case "recria-operario":
      return <RecriaOperatorEntry currentUser={currentUser} onSwitchUser={switchUser} />;
    case "guachera-peon":
      return <GuacheraPeonEntry currentUser={currentUser} onSwitchUser={switchUser} />;
    case "area-pendiente":
      return <PendingAreaView currentUser={currentUser} onSwitchUser={switchUser} />;
    default:
      return null;
  }
}
