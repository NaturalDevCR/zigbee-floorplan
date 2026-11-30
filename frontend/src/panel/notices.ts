import { getTopology } from "../topology";
import type { NetworkState } from "../types";

/** Notices shown in the plan overlay's top-center cell. */
export type OverlayNoticeId = "update" | "no_data" | "bridge_offline" | "scan_hint" | "unlinked";

export interface OverlayNotice {
  id: OverlayNoticeId;
  /** devices without link data; only set for "unlinked" */
  count?: number;
}

export interface OverlayNoticeInput {
  network: NetworkState | null;
  isAdmin: boolean;
  /** a newer frontend bundle is installed than the one running */
  staleBundle: boolean;
  /** the user closed the "no link data" notice this session */
  unlinkedDismissed: boolean;
  /** a floor or the site view is on screen; network notices only make sense over a plan */
  planVisible: boolean;
}

/** Notices to show, in display order: the update notice first, then at most one network notice. */
export function overlayNotices(input: OverlayNoticeInput): OverlayNotice[] {
  const out: OverlayNotice[] = [];
  if (input.staleBundle) out.push({ id: "update" });
  if (!input.planVisible) return out;
  const net = input.network;
  if (net === null || (!net.devices.length && net.bridge_online === null)) {
    out.push({ id: "no_data" });
  } else if (net.bridge_online === false) {
    out.push({ id: "bridge_offline" });
  } else if (net.scan.status !== "scanning") {
    if (!net.links.length) {
      if (input.isAdmin && net.devices.length) out.push({ id: "scan_hint" });
    } else if (!input.unlinkedDismissed) {
      const topo = getTopology(net);
      const count = net.devices.filter((d) => d.type !== "Coordinator" && topo.uplink.get(d.ieee) === null).length;
      if (count) out.push({ id: "unlinked", count });
    }
  }
  return out;
}

export const UNLINKED_DISMISSED_KEY = "zigbee-floorplan:unlinked-dismissed";

/** The slice of Web Storage the dismissal flag needs (sessionStorage in the panel). */
export type FlagStore = Pick<Storage, "getItem" | "setItem">;

function sessionStore(): FlagStore | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null; // accessing storage throws when site data is blocked
  }
}

/** True when the "no link data" notice was closed earlier in this browser tab's session. */
export function loadUnlinkedDismissed(store: FlagStore | null = sessionStore()): boolean {
  try {
    return store?.getItem(UNLINKED_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveUnlinkedDismissed(store: FlagStore | null = sessionStore()): void {
  try {
    store?.setItem(UNLINKED_DISMISSED_KEY, "1");
  } catch {
    /* storage unavailable: the panel's in-memory flag still hides it until reload */
  }
}
