import type { ReadyCalf } from "./types.ts";

/** Calves guachera sent, as one transfer group; groupId null groups the calves that came alone. */
export interface ArrivalGroup {
  groupId: string | null;
  sentBy: string | null;
  sentAt: string | null;
  calves: ReadyCalf[];
}

/** The receiver's call on one calf: accept it (default) or reject it with a reason. */
export interface CalfDecision {
  accept: boolean;
  reason: string;
}

export interface ReceivePlan {
  accepted: string[];
  rejected: { calfId: string; reason: string }[];
  error: string | null;
}

export function calfName(calf: ReadyCalf): string {
  return calf.caravana || calf.senasaId;
}

/** Same rules and messages as the server: a reason per rejection, a pen when some calf is accepted. */
export function receivePlan(
  group: ArrivalGroup,
  decisions: Readonly<Record<string, CalfDecision>>,
  penId: string,
): ReceivePlan {
  const accepted: string[] = [];
  const rejected: { calfId: string; reason: string }[] = [];
  for (const calf of group.calves) {
    const decision = decisions[calf.id];
    if (!decision || decision.accept) {
      accepted.push(calf.id);
      continue;
    }
    const reason = decision.reason.trim();
    if (!reason) {
      return { accepted, rejected, error: `Indicá el motivo del rechazo de ${calfName(calf)}.` };
    }
    rejected.push({ calfId: calf.id, reason });
  }
  if (accepted.length > 0 && !penId) return { accepted, rejected, error: "Elegí el corral del animal." };
  return { accepted, rejected, error: null };
}
