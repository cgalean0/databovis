// The backend identifies a calf by a UUID; the prototype seed uses readable ids
// ("T-001"). Only a backend id can be sent back in a request, so every action
// that talks to the API is offered only when this check passes.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isBackendId(id: string): boolean {
  return UUID_PATTERN.test(id);
}
