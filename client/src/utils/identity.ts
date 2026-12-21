/**
 * Spec 024 S7: on admission the receiver confirms the caravana and the botón (the
 * SENASA number); a lost one gets a new number on the same calf. This checks the
 * new numbers with the same rules and messages as the server.
 */
export interface Identity {
  caravana: string | null;
  senasaId: string;
}

export interface IdentityChange {
  caravana: string | null;
  senasaId: string;
}

const SENASA_PATTERN = /^[0-9]{10}$/;

export function identityChange(
  current: Identity,
  newCaravana: string,
  newSenasa: string,
): { error: string | null; change: IdentityChange | null } {
  const caravana = newCaravana.trim() || current.caravana;
  const senasaId = newSenasa.trim().toUpperCase() || current.senasaId;
  if (!newCaravana.trim() && !newSenasa.trim()) {
    return { error: "Ingresá la caravana o el botón nuevo.", change: null };
  }
  if (caravana && caravana.length > 32) {
    return { error: "La caravana no puede superar los 32 caracteres.", change: null };
  }
  // Only a new botón is checked: an old one may predate the RF-01 format.
  if (senasaId !== current.senasaId && !SENASA_PATTERN.test(senasaId)) {
    return { error: "El SENASA no cumple el formato de RF-01.", change: null };
  }
  if (caravana === current.caravana && senasaId === current.senasaId) {
    return { error: "La identificación no cambió.", change: null };
  }
  return { error: null, change: { caravana, senasaId } };
}
