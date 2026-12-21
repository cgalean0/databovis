import { identityChange, type IdentityChange } from "../../../utils/identity.ts";
import type { ReadyCalf } from "./types.ts";

/** Calves guachera sent, as one transfer group; groupId null groups the calves that came alone. */
export interface ArrivalGroup {
  groupId: string | null;
  sentBy: string | null;
  sentAt: string | null;
  calves: ReadyCalf[];
}

/**
 * The receiver's call on one calf: accept it (default) or reject it with a reason. An accepted
 * calf needs its identification corroborated (S7): idOk true when caravana and botón match,
 * false when one was lost and gets the new numbers.
 */
export interface CalfDecision {
  accept: boolean;
  reason: string;
  idOk?: boolean;
  newCaravana?: string;
  newSenasa?: string;
}

export interface ReceivePlan {
  accepted: string[];
  rejected: { calfId: string; reason: string }[];
  /** New caravana/botón to apply before admitting (S7). */
  idChanges: ({ calfId: string } & IdentityChange)[];
  error: string | null;
}

export function calfName(calf: ReadyCalf): string {
  return calf.caravana || calf.senasaId;
}

/**
 * Same rules and messages as the server: identification corroborated for each accepted calf,
 * a reason per rejection, a pen when some calf is accepted.
 */
export function receivePlan(
  group: ArrivalGroup,
  decisions: Readonly<Record<string, CalfDecision>>,
  penId: string,
): ReceivePlan {
  const accepted: string[] = [];
  const rejected: { calfId: string; reason: string }[] = [];
  const idChanges: ({ calfId: string } & IdentityChange)[] = [];
  const fail = (error: string): ReceivePlan => ({ accepted, rejected, idChanges, error });
  for (const calf of group.calves) {
    const decision = decisions[calf.id];
    if (!decision || decision.accept) {
      if (decision?.idOk === undefined) return fail(`Corroborá la caravana y el botón de ${calfName(calf)}.`);
      if (!decision.idOk) {
        const checked = identityChange(calf, decision.newCaravana ?? "", decision.newSenasa ?? "");
        if (checked.error || !checked.change) return fail(`${calfName(calf)}: ${checked.error}`);
        idChanges.push({ calfId: calf.id, ...checked.change });
      }
      accepted.push(calf.id);
      continue;
    }
    const reason = decision.reason.trim();
    if (!reason) return fail(`Indicá el motivo del rechazo de ${calfName(calf)}.`);
    rejected.push({ calfId: calf.id, reason });
  }
  if (accepted.length > 0 && !penId) return fail("Elegí el corral del animal.");
  return { accepted, rejected, idChanges, error: null };
}
