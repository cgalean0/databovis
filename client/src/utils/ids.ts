// The backend identifies a calf by a UUID; the prototype seed uses readable ids
// ("T-001"). Only a backend id can be sent back in a request, so every action
// that talks to the API is offered only when this check passes.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isBackendId(id: string): boolean {
  return UUID_PATTERN.test(id);
}

export const SENASA_PATTERN = /^[0-9]{10}$/;

/** Para enviar al backend: completa con ceros a la izquierda hasta 10 dígitos. */
export function padAnimalId(value?: string): string {
  if (!value) return "";
  const digits = value.trim().replace(/\D/g, "");
  if (!digits) return value.trim();
  return digits.length <= 10 ? digits.padStart(10, "0").slice(-10) : digits;
}

/** Para mostrar en UI: quita ceros extra dejando al menos 4 dígitos. */
export function formatAnimalId(value?: string | null): string {
  if (!value) return "—";
  return value.replace(/^0+(?=\d{4,})/, "");
}

interface AnimalIdentifiers {
  caravana?: string | null;
  senasaId?: string | null;
}

/** The number shown for an animal: its caravana, else its button, always through formatAnimalId. */
export function animalNumber({ caravana, senasaId }: AnimalIdentifiers): string {
  return formatAnimalId(caravana?.trim() || senasaId?.trim() || null);
}

/** Which identifier animalNumber shows, for the small label above it. */
export function animalNumberKind({ caravana }: AnimalIdentifiers): "Caravana" | "Botón" {
  return caravana?.trim() ? "Caravana" : "Botón";
}
