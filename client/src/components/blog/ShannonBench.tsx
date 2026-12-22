import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { WIDGET_BOX } from "./widgetBox";
import { Btn, Lead } from "./widgetParts";
import { cn } from "@/lib/utils";

// Shannon's bench: two switches wired in a row or side by side, either one
// reversed. The truth table fills in as the reader flips them, and each
// challenge asks for a sentence built out of wire.

type Wiring = { series: boolean; notA: boolean; notB: boolean };

const ROWS: [boolean, boolean][] = [
  [true, true],
  [true, false],
  [false, true],
  [false, false],
];
const lit = (w: Wiring, a: boolean, b: boolean) => {
  const ca = w.notA ? !a : a;
  const cb = w.notB ? !b : b;
  return w.series ? ca && cb : ca || cb;
};

const GOALS = [
  { id: "and", table: [true, false, false, false] },
  { id: "or", table: [true, true, true, false] },
  { id: "if", table: [true, false, true, true] },
  { id: "nand", table: [false, true, true, true] },
  { id: "nor", table: [false, false, false, true] },
];

const COPY = {
  en: {
    lead: "Wire the lamp so it lights exactly when the sentence is true.",
    a: "A: it rains",
    b: "B: the key turns",
    goals: {
      and: "it rains AND the key turns",
      or: "it rains OR the key turns",
      if: "IF it rains, THEN the key turns",
      nand: "NOT BOTH: it rains and the key turns",
      nor: "NEITHER it rains NOR the key turns",
    } as Record<string, string>,
    goal: (n: number, of: number) => `Sentence ${n} of ${of}`,
    series: "In a row",
    parallel: "Side by side",
    reverse: (x: string) => `Reverse ${x}`,
    closed: "closed",
    open: "open",
    lamp: "lamp",
    want: "want",
    match: "The wiring is the sentence.",
    flip: "Flip A and B to fill the table.",
    off: "Not yet: some row disagrees.",
    next: "Next sentence",
    ifNote: "If-then lights whenever A is false: a promise about rain is not broken on a dry day. Reversed A, side by side with B, is the same as \"if A then B\".",
    done: "Every sentence here is wire. That is Shannon's thesis.",
    on: "on",
    offWord: "off",
  },
  pt: {
    lead: "Ligue a lâmpada para que acenda exatamente quando a frase for verdadeira.",
    a: "A: chove",
    b: "B: a chave gira",
    goals: {
      and: "chove E a chave gira",
      or: "chove OU a chave gira",
      if: "SE chove, ENTÃO a chave gira",
      nand: "NÃO AMBOS: chove e a chave gira",
      nor: "NEM chove NEM a chave gira",
    } as Record<string, string>,
    goal: (n: number, of: number) => `Frase ${n} de ${of}`,
    series: "Em fila",
    parallel: "Lado a lado",
    reverse: (x: string) => `Inverter ${x}`,
    closed: "fechado",
    open: "aberto",
    lamp: "lâmpada",
    want: "quero",
    match: "A fiação é a frase.",
    flip: "Vire A e B para preencher a tabela.",
    off: "Ainda não: alguma linha discorda.",
    next: "Próxima frase",
    ifNote: "O se-então acende sempre que A é falso: uma promessa sobre a chuva não se quebra num dia seco. A invertido, lado a lado com B, é o mesmo que \"se A então B\".",
    done: "Toda frase aqui é fio. Essa é a tese do Shannon.",
    on: "acesa",
    offWord: "apagada",
  },
};

const INK = "var(--line)";
const LIVE = "var(--accent)";

const Switch = ({ x, y, closed, reversed, label, live }: { x: number; y: number; closed: boolean; reversed: boolean; label: string; live: boolean }) => (
  <g>
    <rect x={x - 3} y={y - 3} width={6} height={6} fill="var(--bone)" />
    <rect x={x + 33} y={y - 3} width={6} height={6} fill="var(--bone)" />
    {closed ? (
      <rect x={x} y={y - 2} width={36} height={4} fill={live ? LIVE : "var(--bone)"} />
    ) : (
      <line x1={x} y1={y} x2={x + 30} y2={y - 16} stroke="var(--bone)" strokeWidth={4} />
    )}
    <text x={x + 18} y={y + 20} textAnchor="middle" fontSize={12} fontFamily="var(--mono)" fill={reversed ? "var(--danger)" : "var(--soft)"}>
      {reversed ? `¬${label}` : label}
    </text>
  </g>
);

export function ShannonBench({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const [a, setA] = useState(false);
  const [b, setB] = useState(false);
  const [w, setW] = useState<Wiring>({ series: true, notA: false, notB: false });
  const [goal, setGoal] = useState(0);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([3]));

  const rowOf = (x: boolean, y: boolean) => ROWS.findIndex(([p, q]) => p === x && q === y);
  const flip = (which: "a" | "b") => {
    const na = which === "a" ? !a : a;
    const nb = which === "b" ? !b : b;
    setA(na);
    setB(nb);
    setSeen((s) => new Set(s).add(rowOf(na, nb)));
  };
  const rewire = (next: Wiring) => {
    setW(next);
    setSeen(new Set([rowOf(a, b)]));
  };

  const on = lit(w, a, b);
  const target = GOALS[goal];
  const table = ROWS.map(([p, q]) => lit(w, p, q));
  const matched = table.every((v, i) => v === target.table[i]);
  const filled = seen.size === 4;
  const ca = w.notA ? !a : a;
  const cb = w.notB ? !b : b;
  const wire = on ? LIVE : INK;

  return (
    <span role="group" aria-label={label} className={WIDGET_BOX}>
      <Lead>{copy.lead}</Lead>

      <span className="flex w-full flex-col items-center gap-1 border-[3px] border-[var(--dark)] bg-[var(--ink)] px-3 py-2 text-center">
        <span className="font-mono text-xs uppercase tracking-wider text-[var(--mid)]">{copy.goal(goal + 1, GOALS.length)}</span>
        <span className="font-['League_Spartan',sans-serif] text-lg font-bold text-[var(--bone)]">{copy.goals[target.id]}</span>
      </span>

      <svg viewBox="0 0 260 130" className="w-full max-w-[420px]" shapeRendering="crispEdges" role="img" aria-label={`${copy.lamp}: ${on ? copy.on : copy.offWord}`}>
        <rect x={14} y={52} width={20} height={4} fill="var(--bone)" />
        <rect x={18} y={60} width={12} height={4} fill="var(--bone)" />
        <rect x={22} y={20} width={4} height={32} fill={wire} />
        <rect x={22} y={64} width={4} height={46} fill={wire} />
        <rect x={22} y={106} width={210} height={4} fill={wire} />
        <rect x={228} y={78} width={4} height={32} fill={wire} />
        {w.series ? (
          <>
            <rect x={22} y={20} width={40} height={4} fill={wire} />
            <Switch x={62} y={22} closed={ca} reversed={w.notA} label="A" live={on} />
            <rect x={98} y={20} width={34} height={4} fill={ca ? wire : INK} />
            <Switch x={132} y={22} closed={cb} reversed={w.notB} label="B" live={on} />
            <rect x={168} y={20} width={64} height={4} fill={ca && cb ? wire : INK} />
          </>
        ) : (
          <>
            <rect x={22} y={20} width={42} height={4} fill={wire} />
            <rect x={60} y={20} width={4} height={44} fill={wire} />
            <rect x={60} y={8} width={4} height={12} fill={wire} />
            <rect x={60} y={8} width={30} height={4} fill={wire} />
            <Switch x={90} y={10} closed={ca} reversed={w.notA} label="A" live={on && ca} />
            <rect x={60} y={60} width={30} height={4} fill={wire} />
            <Switch x={90} y={62} closed={cb} reversed={w.notB} label="B" live={on && cb} />
            <rect x={126} y={8} width={44} height={4} fill={ca ? LIVE : INK} />
            <rect x={126} y={60} width={44} height={4} fill={cb ? LIVE : INK} />
            <rect x={168} y={8} width={4} height={56} fill={on ? LIVE : INK} />
            <rect x={168} y={20} width={64} height={4} fill={on ? LIVE : INK} />
          </>
        )}
        <rect x={228} y={20} width={4} height={30} fill={on ? LIVE : INK} />
        <rect x={218} y={50} width={24} height={24} fill={on ? "var(--accent-hi)" : "var(--dark)"} />
        <rect x={222} y={74} width={16} height={6} fill="var(--mid)" />
        {on && (
          <>
            <rect x={210} y={58} width={4} height={4} fill="var(--accent-hi)" />
            <rect x={246} y={58} width={4} height={4} fill="var(--accent-hi)" />
            <rect x={228} y={40} width={4} height={4} fill="var(--accent-hi)" />
          </>
        )}
      </svg>

      <span className="flex flex-wrap justify-center gap-2">
        <Btn active={a} aria-pressed={a} onClick={() => flip("a")}>{copy.a}</Btn>
        <Btn active={b} aria-pressed={b} onClick={() => flip("b")}>{copy.b}</Btn>
      </span>
      <span className="flex flex-wrap justify-center gap-2">
        <Btn onClick={() => rewire({ ...w, series: !w.series })}>{w.series ? copy.parallel : copy.series}</Btn>
        <Btn aria-pressed={w.notA} onClick={() => rewire({ ...w, notA: !w.notA })} className={w.notA ? "border-[var(--danger)]" : undefined}>{copy.reverse("A")}</Btn>
        <Btn aria-pressed={w.notB} onClick={() => rewire({ ...w, notB: !w.notB })} className={w.notB ? "border-[var(--danger)]" : undefined}>{copy.reverse("B")}</Btn>
      </span>

      <span role="table" className="grid w-full max-w-sm grid-cols-4 border-[3px] border-[var(--dark)] text-center font-mono text-sm">
        <span role="row" className="contents">
          {["A", "B", copy.lamp, copy.want].map((h) => (
            <span key={h} role="columnheader" className="border-b-2 border-[var(--dark)] bg-[var(--ink)] py-1 text-[var(--accent)]">{h}</span>
          ))}
        </span>
        {ROWS.map(([p, q], i) => {
          const known = seen.has(i);
          const here = p === a && q === b;
          const wrong = known && table[i] !== target.table[i];
          return (
            <span key={i} role="row" className={cn("contents", here && "[&>*]:bg-[var(--ink)]")}>
              <span role="cell" className="py-1 text-[var(--bone)]">{p ? "T" : "F"}</span>
              <span role="cell" className="py-1 text-[var(--bone)]">{q ? "T" : "F"}</span>
              <span role="cell" className={cn("py-1", wrong ? "text-[var(--danger)]" : "text-[var(--accent-hi)]")}>{known ? (table[i] ? "T" : "F") : "?"}</span>
              <span role="cell" className="py-1 text-[var(--mid)]">{target.table[i] ? "T" : "F"}</span>
            </span>
          );
        })}
      </span>

      <span aria-live="polite" className="block min-h-[3rem] max-w-md text-center font-mono text-sm leading-snug text-[var(--soft)]">
        {!filled ? copy.flip : matched ? (
          <>
            <span className="block font-['League_Spartan',sans-serif] text-base font-bold text-[var(--accent)]">{copy.match}</span>
            {target.id === "if" && <span className="mt-1 block">{copy.ifNote}</span>}
            {goal === GOALS.length - 1 && <span className="mt-1 block text-[var(--bone)]">{copy.done}</span>}
          </>
        ) : copy.off}
      </span>

      {filled && matched && goal < GOALS.length - 1 && (
        <Btn
          cta
          active
          onClick={() => {
            setGoal((g) => g + 1);
            setSeen(new Set([rowOf(a, b)]));
          }}
        >
          {copy.next}
        </Btn>
      )}
    </span>
  );
}
