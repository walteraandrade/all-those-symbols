import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { WIDGET_BOX } from "./widgetBox";
import { Btn, Lead } from "./widgetParts";
import { cn } from "@/lib/utils";

// The bug from the second day, made of events instead of switches: two
// screens get the same taps and the same replies from a fake network. One
// keeps three booleans, the other a state machine. Replies arrive out of
// order and the Wi-Fi drops, and only one of them stays coherent.

type Album = "cats" | "dogs";
type Flags = { loading: boolean; error: boolean; data: Album | null; tab: Album | null };
type Machine = { state: "idle" | "loading" | "data" | "error"; album: Album | null };
type Flight = { id: number; album: Album; at: number; ok: boolean };
type Log = { id: number; text: string; ignored: boolean };

const LATENCY: Record<Album, number> = { cats: 26, dogs: 7 };
const TICK = 100;

const COPY = {
  en: {
    lead: "Tap Cats, then Dogs right away. Then turn the Wi-Fi off and tap again.",
    albums: { cats: "Cats", dogs: "Dogs" },
    wifi: (on: boolean) => (on ? "Wi-Fi: on" : "Wi-Fi: off"),
    flags: "Three booleans",
    machine: "State machine",
    loading: "Loading…",
    error: "Something went wrong",
    photos: (a: string) => `${a} photos`,
    empty: "Pick an album",
    wrong: "wrong album",
    mixed: "says two things",
    tap: (a: string) => `you tap ${a}`,
    reply: (a: string) => `reply: ${a}`,
    fail: (a: string) => `failed: ${a}`,
    ignored: (why: string) => `machine ignores it: ${why}`,
    stale: "not waiting for that album",
    log: "Events",
    moral: (bad: number) =>
      bad === 0
        ? "No impossible screen yet. Try the race."
        : `The booleans showed ${bad} impossible ${bad === 1 ? "screen" : "screens"}. Nobody turned two switches on: the order of events did.`,
    reset: "Start over",
  },
  pt: {
    lead: "Toque em Gatos e logo depois em Cachorros. Depois desligue o Wi-Fi e toque de novo.",
    albums: { cats: "Gatos", dogs: "Cachorros" },
    wifi: (on: boolean) => (on ? "Wi-Fi: ligado" : "Wi-Fi: desligado"),
    flags: "Três booleanos",
    machine: "Máquina de estados",
    loading: "Carregando…",
    error: "Algo deu errado",
    photos: (a: string) => `Fotos de ${a.toLowerCase()}`,
    empty: "Escolha um álbum",
    wrong: "álbum errado",
    mixed: "diz duas coisas",
    tap: (a: string) => `você toca em ${a}`,
    reply: (a: string) => `resposta: ${a}`,
    fail: (a: string) => `falhou: ${a}`,
    ignored: (why: string) => `a máquina ignora: ${why}`,
    stale: "não está esperando esse álbum",
    log: "Eventos",
    moral: (bad: number) =>
      bad === 0
        ? "Nenhuma tela impossível ainda. Tente a corrida."
        : `Os booleanos mostraram ${bad} ${bad === 1 ? "tela impossível" : "telas impossíveis"}. Ninguém ligou dois interruptores: foi a ordem dos eventos.`,
    reset: "Recomeçar",
  },
};

const FRESH_FLAGS: Flags = { loading: false, error: false, data: null, tab: null };
const FRESH_MACHINE: Machine = { state: "idle", album: null };

const Phone = ({ title, tab, children, bad }: { title: string; tab: string | null; children: React.ReactNode; bad?: string }) => (
  <span className="flex min-w-0 flex-1 flex-col gap-2">
    <span className="text-center font-mono text-xs uppercase tracking-wider text-[var(--mid)]">{title}</span>
    <span className={cn("relative flex min-h-40 flex-col gap-2 border-[3px] bg-[var(--ink)] p-3 font-mono text-sm", bad ? "border-[var(--danger)]" : "border-[var(--line)]")}>
      <span className="border-b-2 border-[var(--dark)] pb-1 text-xs text-[var(--soft)]">{tab ?? "—"}</span>
      {children}
      {bad && (
        <span className="absolute -right-2 -top-3 -rotate-3 border-2 border-[var(--danger)] bg-[var(--ink)] px-1 text-xs uppercase text-[var(--danger)]">{bad}</span>
      )}
    </span>
  </span>
);

const Photos = ({ label }: { label: string }) => (
  <span className="flex flex-col gap-1">
    <span className="grid grid-cols-3 gap-1">
      {[0, 1, 2].map((i) => (
        <span key={i} className="aspect-square bg-[var(--accent-mid)]" />
      ))}
    </span>
    <span className="text-xs text-[var(--bone)]">{label}</span>
  </span>
);

export function RaceWidget({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const [now, setNow] = useState(0);
  const [wifi, setWifi] = useState(true);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [flags, setFlags] = useState<Flags>(FRESH_FLAGS);
  const [machine, setMachine] = useState<Machine>(FRESH_MACHINE);
  const [log, setLog] = useState<Log[]>([]);
  const [bad, setBad] = useState(0);
  const seq = useRef(0);
  const name = (a: Album) => copy.albums[a];

  const note = (text: string, ignored = false) => setLog((l) => [...l.slice(-7), { id: ++seq.current, text, ignored }]);

  useEffect(() => {
    if (!flights.length) return;
    const t = window.setInterval(() => setNow((n) => n + 1), TICK);
    return () => window.clearInterval(t);
  }, [flights.length]);

  useEffect(() => {
    const landed = flights.filter((f) => f.at <= now);
    if (!landed.length) return;
    setFlights((fs) => fs.filter((f) => f.at > now));
    let m = machine;
    for (const f of landed) {
      note(f.ok ? copy.reply(name(f.album)) : copy.fail(name(f.album)));
      // the usual hand-written handlers: set what the reply says, forget the rest
      setFlags((s) => (f.ok ? { ...s, loading: false, data: f.album } : { ...s, loading: false, error: true }));
      if (m.state !== "loading" || m.album !== f.album) note(copy.ignored(copy.stale), true);
      else m = { state: f.ok ? "data" : "error", album: f.album };
    }
    setMachine(m);
  }, [now]);

  const flagsWrong = flags.data !== null && flags.tab !== flags.data;
  const flagsMixed = [flags.loading, flags.error, flags.data !== null].filter(Boolean).length > 1;
  const flagsBad = flagsWrong ? copy.wrong : flagsMixed ? copy.mixed : undefined;
  const last = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (flagsBad && flagsBad !== last.current) setBad((n) => n + 1);
    last.current = flagsBad;
  }, [flagsBad, flags]);

  const tap = (album: Album) => {
    note(copy.tap(name(album)));
    setFlags((s) => ({ ...s, loading: true, tab: album }));
    setMachine({ state: "loading", album });
    setFlights((fs) => [...fs, { id: ++seq.current, album, at: now + (wifi ? LATENCY[album] : 8), ok: wifi }]);
  };

  const reset = () => {
    setFlights([]);
    setFlags(FRESH_FLAGS);
    setMachine(FRESH_MACHINE);
    setLog([]);
    setBad(0);
    setWifi(true);
    last.current = undefined;
  };

  return (
    <span role="group" aria-label={label} className={WIDGET_BOX}>
      <Lead>{copy.lead}</Lead>

      <span className="flex flex-wrap justify-center gap-2">
        <Btn onClick={() => tap("cats")}>{copy.albums.cats}</Btn>
        <Btn onClick={() => tap("dogs")}>{copy.albums.dogs}</Btn>
        <Btn aria-pressed={!wifi} onClick={() => setWifi((w) => !w)} className={wifi ? undefined : "border-[var(--danger)]"}>
          {copy.wifi(wifi)}
        </Btn>
      </span>

      <span className="flex w-full flex-col gap-4 sm:flex-row">
        <Phone title={copy.flags} tab={flags.tab && name(flags.tab)} bad={flagsBad}>
          {!flags.tab && <span className="text-[var(--mid)]">{copy.empty}</span>}
          {flags.loading && <span className="text-[var(--accent)]">{copy.loading}</span>}
          {flags.error && <span className="text-[var(--danger)]">{copy.error}</span>}
          {flags.data && <Photos label={copy.photos(name(flags.data))} />}
        </Phone>
        <Phone title={copy.machine} tab={machine.album && name(machine.album)}>
          {machine.state === "idle" && <span className="text-[var(--mid)]">{copy.empty}</span>}
          {machine.state === "loading" && <span className="text-[var(--accent)]">{copy.loading}</span>}
          {machine.state === "error" && <span className="text-[var(--danger)]">{copy.error}</span>}
          {machine.state === "data" && machine.album && <Photos label={copy.photos(name(machine.album))} />}
          <span className="mt-auto flex flex-wrap gap-1 pt-1 text-[10px] uppercase">
            {(["idle", "loading", "data", "error"] as const).map((s) => (
              <span key={s} className={cn("border-2 px-1", s === machine.state ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--dark)] text-[var(--mid)]")}>{s}</span>
            ))}
          </span>
        </Phone>
      </span>

      <span className="flex w-full flex-col border-[3px] border-[var(--dark)] bg-[var(--ink)] p-3 font-mono text-xs">
        <span className="mb-1 uppercase tracking-wider text-[var(--mid)]">{copy.log}</span>
        <span role="log" aria-live="polite" className="flex min-h-24 flex-col gap-0.5">
          {log.map((l) => (
            <span key={l.id} className={l.ignored ? "pl-4 text-[var(--accent)]" : "text-[var(--soft)]"}>
              {l.ignored ? "↳ " : "› "}
              {l.text}
            </span>
          ))}
        </span>
      </span>

      <span aria-live="polite" className="block max-w-md text-center font-mono text-sm leading-snug text-[var(--bone)]">{copy.moral(bad)}</span>
      {log.length > 0 && <Btn onClick={reset}>{copy.reset}</Btn>}
    </span>
  );
}
