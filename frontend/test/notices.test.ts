import { describe, expect, it } from "vitest";
import { translator } from "../src/i18n";
import {
  loadUnlinkedDismissed,
  overlayNotices,
  saveUnlinkedDismissed,
  UNLINKED_DISMISSED_KEY,
  type FlagStore,
  type OverlayNoticeInput,
} from "../src/panel/notices";
import type { DeviceType, NetworkState, ZDevice, ZLink } from "../src/types";

const dev = (ieee: string, type: DeviceType): ZDevice => ({
  ieee, name: ieee, type, model: null, vendor: null, description: null, power_source: null,
  network_address: null, interview_completed: true, supported: true, available: true,
  lqi: null, battery: null, last_seen: null, ha_device_id: null,
});

const link = (a: string, b: string, lqi = 200): ZLink => ({
  a: a < b ? a : b, b: a < b ? b : a, lqi, lqi_ab: lqi, lqi_ba: lqi, relationship: "sibling", parent: null, depth: null,
});

const net = (devices: ZDevice[], links: ZLink[], extra: Partial<NetworkState> = {}): NetworkState => ({
  bridge_online: true, devices, links, scan: { status: "idle", last_scan: null, error: null }, ...extra,
});

const input = (network: NetworkState | null, over: Partial<OverlayNoticeInput> = {}): OverlayNoticeInput => ({
  network, isAdmin: true, staleBundle: false, unlinkedDismissed: false, planVisible: true, ...over,
});

// C–R–S are linked; Y and Z have no link data. A fresh object each call (getTopology caches per object).
const mesh = () =>
  net(
    [dev("C", "Coordinator"), dev("R", "Router"), dev("S", "EndDevice"), dev("Y", "EndDevice"), dev("Z", "Router")],
    [link("C", "R", 220), link("R", "S", 180)],
  );

const memory = (): FlagStore & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe("overlayNotices", () => {
  it("reports missing data when there is no network state", () => {
    expect(overlayNotices(input(null))).toEqual([{ id: "no_data" }]);
  });

  it("reports missing data when the bridge state is unknown and there are no devices", () => {
    expect(overlayNotices(input(net([], [], { bridge_online: null })))).toEqual([{ id: "no_data" }]);
  });

  it("reports an offline bridge", () => {
    expect(overlayNotices(input(net([dev("C", "Coordinator")], [], { bridge_online: false })))).toEqual([{ id: "bridge_offline" }]);
  });

  it("suggests a scan to admins only when there are devices but no links", () => {
    const n = () => net([dev("C", "Coordinator"), dev("R", "Router")], []);
    expect(overlayNotices(input(n()))).toEqual([{ id: "scan_hint" }]);
    expect(overlayNotices(input(n(), { isAdmin: false }))).toEqual([]);
  });

  it("shows no link notice while a scan is running", () => {
    const scanning = { status: "scanning" as const, last_scan: null, error: null };
    expect(overlayNotices(input(net([dev("C", "Coordinator"), dev("R", "Router")], [], { scan: scanning })))).toEqual([]);
    expect(overlayNotices(input({ ...mesh(), scan: scanning }))).toEqual([]);
  });

  it("counts devices without link data, ignoring the coordinator", () => {
    expect(overlayNotices(input(mesh()))).toEqual([{ id: "unlinked", count: 2 }]);
  });

  it("shows nothing when every device has an uplink", () => {
    expect(overlayNotices(input(net([dev("C", "Coordinator"), dev("R", "Router")], [link("C", "R")])))).toEqual([]);
  });

  it("dismissal hides only the unlinked notice", () => {
    expect(overlayNotices(input(mesh(), { unlinkedDismissed: true }))).toEqual([]);
    expect(overlayNotices(input(null, { unlinkedDismissed: true }))).toEqual([{ id: "no_data" }]);
    expect(overlayNotices(input(net([dev("C", "Coordinator")], [], { bridge_online: false }), { unlinkedDismissed: true }))).toEqual([
      { id: "bridge_offline" },
    ]);
  });

  it("puts the update notice first and stacks it with a network notice", () => {
    expect(overlayNotices(input(mesh(), { staleBundle: true })).map((n) => n.id)).toEqual(["update", "unlinked"]);
  });

  it("without a plan on screen shows only the update notice", () => {
    expect(overlayNotices(input(null, { planVisible: false }))).toEqual([]);
    expect(overlayNotices(input(mesh(), { planVisible: false, staleBundle: true }))).toEqual([{ id: "update" }]);
  });
});

describe("unlinked dismissal flag", () => {
  it("round-trips through the store", () => {
    const store = memory();
    expect(loadUnlinkedDismissed(store)).toBe(false);
    saveUnlinkedDismissed(store);
    expect(store.data.get(UNLINKED_DISMISSED_KEY)).toBe("1");
    expect(loadUnlinkedDismissed(store)).toBe(true);
  });

  it("ignores foreign values", () => {
    const store = memory();
    store.data.set(UNLINKED_DISMISSED_KEY, "true");
    expect(loadUnlinkedDismissed(store)).toBe(false);
  });

  it("tolerates missing or throwing storage", () => {
    const broken: FlagStore = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(loadUnlinkedDismissed(null)).toBe(false);
    expect(() => saveUnlinkedDismissed(null)).not.toThrow();
    expect(loadUnlinkedDismissed(broken)).toBe(false);
    expect(() => saveUnlinkedDismissed(broken)).not.toThrow();
  });
});

describe("banner.dismiss label", () => {
  it("exists in English and Spanish", () => {
    expect(translator("en")("banner.dismiss")).toBe("Hide for this session");
    expect(translator("es")("banner.dismiss")).toBe("Ocultar durante esta sesión");
  });
});
