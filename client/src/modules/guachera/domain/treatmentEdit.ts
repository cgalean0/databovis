import type { ProtocoloMedicamento } from "../../../app/data/clinicalTypes.ts";

/**
 * Drugs of a treatment after the clinical form saves it (finding 017-01). The
 * form shows and edits only the first drug: it takes the typed values and keeps
 * its id (so the server keeps its given doses); every other drug of a protocol
 * stays exactly as it was. A new treatment gets one new drug.
 */
export function editedDrugs(
  previous: readonly ProtocoloMedicamento[] | undefined,
  shown: Omit<ProtocoloMedicamento, "id">,
  newId: () => string,
): ProtocoloMedicamento[] {
  if (!previous || previous.length === 0) return [{ ...shown, id: newId() }];
  const [first, ...rest] = previous;
  return [{ ...first, ...shown, id: first.id }, ...rest];
}
