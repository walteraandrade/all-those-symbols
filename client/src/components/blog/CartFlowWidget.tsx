import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { WIDGET_BOX } from "./widgetBox";
import { Btn, Lead, Status } from "./widgetParts";
import { cn } from "@/lib/utils";

type Step = 0 | 1 | 2;
const PRICE = 12;
const MELT = 999;

const CODE: Record<Step, { bad: string[]; good: string[]; culprit: number }> = {
  0: {
    bad: ["const [items, setItems] = useState([])", "", "useEffect(() => {", "  setItems(items.map(withPrice))", "}, [items])"],
    good: ["const [items, setItems] = useState([])", "", "const priced = items.map(withPrice)"],
    culprit: 3,
  },
  1: {
    bad: ["const { items, add } = useCartStore()", "const [cart, setCart] = useState(items)", "", "const addItem = (item) =>", "  setCart([...cart, item])"],
    good: ["const { items, add } = useCartStore()", "", "const addItem = (item) => add(item)"],
    culprit: 1,
  },
  2: {
    bad: ["9 files, +412 −380", "  new cartReducer, one CartContext,", "  every screen reads it,", "  tests updated"],
    good: ["9 files, reviewed", "  header, cart and checkout read one reducer"],
    culprit: 0,
  },
};

const COPY = {
  en: {
    lead: "The same cart, written by AI three times. Add items, then click the line you think is guilty.",
    steps: ["Bad useEffect", "Second source of truth", "The rewrite"],
    add: "Add item",
    header: "Header",
    cart: "Cart",
    renders: "Renders",
    find: "Click the guilty line.",
    find2: "Click the diff to review it.",
    reviewed: "Reviewed.",
    fixedLine: "Fixed.",
    status: {
      0: (looping: boolean, fixed: boolean) =>
        fixed
          ? "The price is computed during render. No effect, no loop: one render per change."
          : looping
            ? "Maximum update depth exceeded. The effect writes the state it reads, so the arrow comes back to where it started."
            : "Add an item and watch the renders.",
      1: (h: number, c: number, fixed: boolean) =>
        fixed
          ? `One source. Header and cart both read the store: $${c}.`
          : h === c
            ? "Add an item."
            : `Header says $${h}, cart says $${c}. The copy forked off the store and never came back.`,
      2: (fixed: boolean) =>
        fixed
          ? "It was better than what we had: one reducer, and every screen reads it. The hard part moved from writing the code to reading it."
          : "Asked for a small fix, the AI replaced the whole cart state. Nine files you didn't write, and you have to decide if they are right.",
    },
    nodes: {
      items: "items", render: "render", effect: "effect", store: "store", copy: "cart copy", headerN: "Header", cartN: "Cart",
      once: "once", priced: "priced", reducer: "cartReducer", checkout: "Checkout",
    },
  },
  pt: {
    lead: "O mesmo carrinho, escrito pela IA três vezes. Adicione itens e clique na linha que você acha culpada.",
    steps: ["useEffect ruim", "Segunda fonte da verdade", "A reescrita"],
    add: "Adicionar item",
    header: "Cabeçalho",
    cart: "Carrinho",
    renders: "Renders",
    find: "Clique na linha culpada.",
    find2: "Clique no diff para revisar.",
    reviewed: "Revisado.",
    fixedLine: "Corrigido.",
    status: {
      0: (looping: boolean, fixed: boolean) =>
        fixed
          ? "O preço é calculado durante o render. Sem efeito, sem ciclo: um render por mudança."
          : looping
            ? "Maximum update depth exceeded. O efeito escreve o estado que ele lê, então a seta volta para onde começou."
            : "Adicione um item e olhe os renders.",
      1: (h: number, c: number, fixed: boolean) =>
        fixed
          ? `Uma fonte só. Cabeçalho e carrinho leem o store: $${c}.`
          : h === c
            ? "Adicione um item."
            : `O cabeçalho diz $${h}, o carrinho diz $${c}. A cópia se separou do store e nunca mais voltou.`,
      2: (fixed: boolean) =>
        fixed
          ? "Ficou melhor do que o que a gente tinha: um reducer, e toda tela lê dele. A parte difícil saiu de escrever o código e foi para ler."
          : "Pedida uma correção pequena, a IA trocou todo o estado do carrinho. Nove arquivos que você não escreveu, e é você quem decide se estão certos.",
    },
    nodes: {
      items: "items", render: "render", effect: "efeito", store: "store", copy: "cópia", headerN: "Cabeçalho", cartN: "Carrinho",
      once: "uma vez", priced: "com preço", reducer: "cartReducer", checkout: "Checkout",
    },
  },
};

const Box = ({ x, y, w = 70, text, hot, dim }: { x: number; y: number; w?: number; text: string; hot?: boolean; dim?: boolean }) => (
  <g>
    <rect x={x} y={y} width={w} height={26} fill="var(--ink)" stroke={hot ? "var(--danger)" : dim ? "var(--dark)" : "var(--line)"} strokeWidth={3} />
    <text x={x + w / 2} y={y + 17} textAnchor="middle" fontSize={12} fontFamily="var(--mono)" fill={hot ? "var(--danger)" : "var(--bone)"}>{text}</text>
  </g>
);
const Arrow = ({ d, hot, label, lx, ly }: { d: string; hot?: boolean; label?: string; lx?: number; ly?: number }) => (
  <g>
    <path d={d} fill="none" stroke={hot ? "var(--danger)" : "var(--accent)"} strokeWidth={3} strokeDasharray={hot ? "6 4" : undefined} className={hot ? "esc-march" : undefined} markerEnd={hot ? "url(#cf-hot)" : "url(#cf-ok)"} />
    {label && <text x={lx} y={ly} fontSize={12} fontFamily="var(--mono)" fill="var(--mid)">{label}</text>}
  </g>
);

const Diagram = ({ step, fixed, hot, n }: { step: Step; fixed: boolean; hot: boolean; n: (typeof COPY)["en"]["nodes"] }) => (
  <svg viewBox="0 0 300 110" className="w-full max-w-[420px]" shapeRendering="crispEdges" aria-hidden="true">
    <defs>
      {[["cf-ok", "var(--accent)"], ["cf-hot", "var(--danger)"]].map(([id, c]) => (
        <marker key={id} id={id} viewBox="0 0 6 6" refX={5} refY={3} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0 0 L6 3 L0 6 z" fill={c} />
        </marker>
      ))}
    </defs>
    {step === 0 && (
      <>
        <Box x={10} y={40} text={n.items} />
        <Box x={115} y={40} text={n.render} />
        <Arrow d="M80 53 L111 53" />
        {fixed ? (
          <Box x={220} y={40} text={n.priced} />
        ) : (
          <>
            <Box x={220} y={40} text={n.effect} hot={hot} />
            <Arrow d="M185 53 L216 53" hot={hot} />
            <Arrow d="M255 66 L255 92 L45 92 L45 70" hot={hot} />
          </>
        )}
        {fixed && <Arrow d="M185 53 L216 53" />}
      </>
    )}
    {step === 1 && (
      <>
        <Box x={10} y={40} text={n.store} />
        <Box x={200} y={10} w={90} text={n.headerN} />
        <Box x={200} y={72} w={90} text={n.cartN} hot={hot && !fixed} />
        <Arrow d="M80 50 L196 23" />
        {fixed ? (
          <Arrow d="M80 58 L196 85" />
        ) : (
          <>
            <Box x={104} y={72} w={76} text={n.copy} hot={hot} />
            <Arrow d="M45 66 L45 85 L100 85" hot={hot} label={n.once} lx={50} ly={102} />
            <Arrow d="M180 85 L196 85" hot={hot} />
          </>
        )}
      </>
    )}
    {step === 2 && (
      <>
        <Box x={10} y={40} text={n.store} />
        {fixed ? (
          <>
            <Box x={100} y={40} w={84} text={n.reducer} />
            <Arrow d="M80 53 L96 53" />
            {[n.headerN, n.cartN, n.checkout].map((t, i) => (
              <g key={t}>
                <Box x={210} y={6 + i * 34} w={84} text={t} />
                <Arrow d={`M184 53 L206 ${19 + i * 34}`} />
              </g>
            ))}
          </>
        ) : (
          Array.from({ length: 9 }, (_, i) => (
            <g key={i}>
              <rect x={120 + (i % 3) * 58} y={8 + Math.floor(i / 3) * 34} width={46} height={22} fill="var(--ink)" stroke="var(--line)" strokeWidth={2} />
              <path d={`M80 53 L${118 + (i % 3) * 58} ${19 + Math.floor(i / 3) * 34}`} stroke="var(--dark)" strokeWidth={2} fill="none" />
            </g>
          ))
        )}
      </>
    )}
  </svg>
);

export function CartFlowWidget({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const [step, setStep] = useState<Step>(0);
  const [fixed, setFixed] = useState<Record<Step, boolean>>({ 0: false, 1: false, 2: false });
  const [renders, setRenders] = useState(1);
  const [store, setStore] = useState(0);
  const [cart, setCart] = useState(0);
  const loop = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(loop.current), []);

  const choose = (s: Step) => {
    window.clearInterval(loop.current);
    setStep(s);
    setRenders(1);
    setStore(0);
    setCart(0);
  };

  const add = () => {
    if (step === 0 && !fixed[0]) {
      window.clearInterval(loop.current);
      loop.current = window.setInterval(() => {
        setRenders((r) => {
          if (r + 37 >= MELT) window.clearInterval(loop.current);
          return Math.min(MELT, r + 37);
        });
      }, 60);
      setCart((c) => c + 1);
      setStore((c) => c + 1);
      return;
    }
    setRenders((r) => r + 1);
    setCart((c) => c + 1);
    if (step !== 1 || fixed[1]) setStore((c) => c + 1);
  };

  const fix = (i: number) => {
    if (i !== CODE[step].culprit || fixed[step]) return;
    window.clearInterval(loop.current);
    setFixed((f) => ({ ...f, [step]: true }));
    if (step === 1) setStore(cart);
    if (step === 0) setRenders(1);
  };

  const isFixed = fixed[step];
  const melted = renders >= MELT;
  const header = (step === 1 && !isFixed ? 0 : store) * PRICE;
  const total = cart * PRICE;
  const hot = step === 0 ? renders > 1 && !isFixed : step === 1 && cart > 0 && !isFixed;
  const lines = isFixed ? CODE[step].good : CODE[step].bad;
  const status = step === 0 ? copy.status[0](melted || renders > 1, isFixed) : step === 1 ? copy.status[1](header, total, isFixed) : copy.status[2](isFixed);

  return (
    <span role="group" aria-label={label} className={WIDGET_BOX}>
      <Lead>{copy.lead}</Lead>

      <span role="group" className="flex flex-wrap justify-center gap-2">
        {([0, 1, 2] as Step[]).map((s) => (
          <Btn key={s} aria-pressed={s === step} active={s === step} onClick={() => choose(s)}>
            {s + 1}. {copy.steps[s]}
          </Btn>
        ))}
      </span>

      <Diagram step={step} fixed={isFixed} hot={hot} n={copy.nodes} />

      <span className="grid w-full gap-3 sm:grid-cols-[1fr_auto]">
        <span className="flex flex-col border-[3px] border-[var(--dark)] bg-[var(--ink)] py-2 font-mono text-xs leading-relaxed">
          {lines.map((l, i) => {
            const guilty = !isFixed && i === CODE[step].culprit;
            return (
              <button
                key={`${step}-${isFixed}-${i}`}
                type="button"
                onClick={() => fix(i)}
                disabled={isFixed || !l.trim()}
                className={cn(
                  "min-h-11 cursor-pointer whitespace-pre px-3 text-left text-[var(--soft)] hover:bg-[var(--ink-2)] disabled:cursor-default disabled:hover:bg-transparent",
                  guilty && hot && "text-[var(--bone)]",
                  isFixed && "text-[var(--accent-hi)]",
                )}
              >
                {l || " "}
              </button>
            );
          })}
          <span className="px-3 pt-1 text-[var(--mid)]">{isFixed ? (step === 2 ? copy.reviewed : copy.fixedLine) : step === 2 ? copy.find2 : copy.find}</span>
        </span>
        {step !== 2 && (
          <span className="flex min-w-36 flex-col justify-center border-[3px] border-[var(--line)] px-3 font-mono text-sm">
            {[
              [copy.header, `$${header}`, step === 1 && header !== total],
              [copy.cart, `$${total}`, false],
              [copy.renders, melted ? "999+" : String(renders), step === 0 && renders > 1 && !isFixed],
            ].map(([k, v, warn]) => (
              <span key={String(k)} className="flex justify-between gap-3 border-b-2 border-[var(--dark)] py-1.5 last:border-b-0">
                <span className="text-[var(--mid)]">{k}</span>
                <span className={cn("font-bold tabular-nums", warn ? "text-[var(--danger)]" : "text-[var(--bone)]")}>{v}</span>
              </span>
            ))}
          </span>
        )}
      </span>

      <Status>{status}</Status>

      {step !== 2 && (
        <Btn cta active onClick={add} disabled={step === 0 && melted && !isFixed} className="disabled:opacity-40">
          {copy.add}
        </Btn>
      )}
    </span>
  );
}
