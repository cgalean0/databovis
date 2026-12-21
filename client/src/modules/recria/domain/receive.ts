import type { ReadyCalf } from "./types.ts";

/** Calves guachera sent, as one transfer group; groupId null groups the calves that came alone. */
export interface ArrivalGroup {
  groupId: string | null;
  sentBy: string | null;
  sentAt: string | null;
  calves: ReadyCalf[];
}

/** A group as the screen shows it: a calf that came alone is a group of one (fix). */
export interface ShownGroup extends ArrivalGroup {
  key: string;
}

/** Calves per page inside a group card (fix). */
export const ARRIVAL_PAGE_SIZE = 5;

/** The receiver's call on one calf: admit it (checked), reject it with a reason, or leave it waiting. */
export interface CalfChoice {
  mode: "ingresar" | "rechazar";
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

/** No "enviados de a uno": each calf without a group becomes a group of one. */
export function arrivalGroups(groups: readonly ArrivalGroup[]): ShownGroup[] {
  return groups.flatMap((group) =>
    group.groupId
      ? [{ ...group, key: group.groupId }]
      : group.calves.map((calf) => ({ ...group, calves: [calf], key: `solo-${calf.id}` })),
  );
}

/**
 * Same rules and messages as the server: at least one calf, a reason per rejection, a pen when
 * some calf is admitted. Calves with no choice stay waiting for a later step (another pen).
 */
export function receivePlan(
  group: ArrivalGroup,
  choices: Readonly<Record<string, CalfChoice | undefined>>,
  penId: string,
): ReceivePlan {
  const accepted: string[] = [];
  const rejected: { calfId: string; reason: string }[] = [];
  const fail = (error: string): ReceivePlan => ({ accepted, rejected, error });
  for (const calf of group.calves) {
    const choice = choices[calf.id];
    if (!choice) continue;
    if (choice.mode === "ingresar") {
      accepted.push(calf.id);
      continue;
    }
    const reason = choice.reason.trim();
    if (!reason) return fail(`Indicá el motivo del rechazo de ${calfName(calf)}.`);
    rejected.push({ calfId: calf.id, reason });
  }
  if (accepted.length === 0 && rejected.length === 0) return fail("Elegí al menos un animal.");
  if (accepted.length > 0 && !penId) return fail("Elegí el corral del animal.");
  return { accepted, rejected, error: null };
}
