import type { ViewportTier } from "../../hooks/useViewportTier";

/** Which menus the vet layout shows: below desktop only the bottom menu (feature 026 S11). */
export function vetMenus(tier: ViewportTier): { burger: boolean; bottomNav: boolean; sidebar: boolean } {
  const desktop = tier === "desktop";
  return { burger: false, bottomNav: !desktop, sidebar: desktop };
}
