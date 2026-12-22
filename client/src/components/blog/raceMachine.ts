export type Album = "cats" | "dogs";
export type Flags = { loading: boolean; error: boolean; data: Album | null; tab: Album | null };
export type Machine = { state: "idle" | "loading" | "data" | "error"; album: Album | null; waiting: number | null };
export type Flight = { id: number; album: Album; at: number; ok: boolean };
export type Event = { kind: "tap" | "reply" | "fail"; album: Album } | { kind: "ignored" };
export type Log = { id: number; event: Event };

const LATENCY: Record<Album, number> = { cats: 26, dogs: 7 };

const FRESH_FLAGS: Flags = { loading: false, error: false, data: null, tab: null };
const FRESH_MACHINE: Machine = { state: "idle", album: null, waiting: null };

export type Race = { now: number; flights: Flight[]; flags: Flags; machine: Machine; log: Log[]; seq: number; bad: number; shown?: "wrong" | "mixed" };
export type RaceAction = { type: "tick" } | { type: "tap"; album: Album; wifi: boolean } | { type: "reset" };

export const FRESH_RACE: Race = { now: 0, flights: [], flags: FRESH_FLAGS, machine: FRESH_MACHINE, log: [], seq: 0, bad: 0 };

export const flagsProblem = (f: Flags): "wrong" | "mixed" | undefined =>
  f.data !== null && f.tab !== f.data ? "wrong" : [f.loading, f.error, f.data !== null].filter(Boolean).length > 1 ? "mixed" : undefined;

const logged = (r: Race, event: Event): Race => ({ ...r, seq: r.seq + 1, log: [...r.log.slice(-7), { id: r.seq + 1, event }] });

const counted = (r: Race): Race => {
  const shown = flagsProblem(r.flags);
  return { ...r, shown, bad: shown && shown !== r.shown ? r.bad + 1 : r.bad };
};

const naive = (f: Flags, flight: Flight): Flags =>
  flight.ok ? { ...f, loading: false, data: flight.album } : { ...f, loading: false, error: true };

const land = (r: Race, flight: Flight): Race => {
  const heard = logged({ ...r, flags: naive(r.flags, flight) }, { kind: flight.ok ? "reply" : "fail", album: flight.album });
  if (r.machine.waiting !== flight.id) return counted(logged(heard, { kind: "ignored" }));
  return counted({ ...heard, machine: { state: flight.ok ? "data" : "error", album: flight.album, waiting: null } });
};

export const race = (r: Race, action: RaceAction): Race => {
  if (action.type === "reset") return FRESH_RACE;
  if (action.type === "tap") {
    const { album, wifi } = action;
    const tapped = logged(r, { kind: "tap", album });
    const id = tapped.seq + 1;
    return counted({
      ...tapped,
      seq: id,
      flags: { ...tapped.flags, loading: true, error: false, data: null, tab: album },
      machine: { state: "loading", album, waiting: id },
      flights: [...tapped.flights, { id, album, at: r.now + (wifi ? LATENCY[album] : 8), ok: wifi }],
    });
  }
  const now = r.now + 1;
  const landed = r.flights.filter((f) => f.at <= now);
  return landed.reduce(land, { ...r, now, flights: r.flights.filter((f) => f.at > now) });
};
