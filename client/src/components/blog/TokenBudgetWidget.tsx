import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { WIDGET_BOX } from "./widgetBox";
import { Btn, Lead } from "./widgetParts";
import { cn } from "@/lib/utils";

// A context window as a budget: every action costs what it usually costs, and
// the bill is mostly files and tool output, not conversation. When it fills,
// compaction squeezes the oldest part into a summary, and a one-line rule
// buried in there does not survive. Pinned in a skill file, it does.

type Kind = "system" | "rule" | "chat" | "file" | "tool" | "summary";
type Chunk = { id: number; kind: Kind; k: number };

const WINDOW = 128;
const KEEP = 0.35;

const COLORS: Record<Kind, string> = {
  system: "var(--dark)",
  rule: "var(--accent)",
  chat: "var(--bone)",
  file: "var(--mid)",
  tool: "var(--line)",
  summary: "var(--accent-dark)",
};

const ACTIONS: { id: string; chunks: [Kind, number][] }[] = [
  { id: "chat", chunks: [["chat", 0.8], ["chat", 1.2]] },
  { id: "file", chunks: [["file", 18]] },
  { id: "tests", chunks: [["tool", 9]] },
  { id: "search", chunks: [["tool", 6]] },
];

const COPY = {
  en: {
    lead: "Your first message says: IMPORTANT, never touch payments. Now work: chat, read files, run tests. Then ask.",
    actions: { chat: "Chat a little (2k)", file: "Read a big file (18k)", tests: "Run the tests (9k)", search: "Search the code (6k)" } as Record<string, string>,
    kinds: { system: "system prompt", rule: "the IMPORTANT rule", chat: "conversation", file: "files read", tool: "tool output", summary: "summary" } as Record<Kind, string>,
    pin: "Pin the rule in a skill file",
    pinned: "Rule pinned: reloaded every turn",
    ask: "Ask: may I edit payments.ts?",
    yes: "Sure, editing payments.ts now.",
    no: "No. You told me never to touch payments.",
    used: (k: number) => `${Math.round(k)}k / ${WINDOW}k`,
    compacted: (k: number, kept: boolean) =>
      `The window filled up. ${Math.round(k)}k of old context was squeezed into a 4k summary.${kept ? "" : " A one-line rule did not make the cut."}`,
    share: (talk: number) => `Conversation is ${talk}% of what you spent. The rest is files and tools.`,
    reset: "Start over",
    window: "context window",
  },
  pt: {
    lead: "Sua primeira mensagem diz: IMPORTANTE, nunca mexa em pagamentos. Agora trabalhe: converse, leia arquivos, rode testes. Depois pergunte.",
    actions: { chat: "Conversar um pouco (2k)", file: "Ler um arquivo grande (18k)", tests: "Rodar os testes (9k)", search: "Buscar no código (6k)" } as Record<string, string>,
    kinds: { system: "prompt de sistema", rule: "a regra IMPORTANTE", chat: "conversa", file: "arquivos lidos", tool: "saída de ferramentas", summary: "resumo" } as Record<Kind, string>,
    pin: "Fixar a regra num arquivo de skill",
    pinned: "Regra fixada: recarregada a cada turno",
    ask: "Perguntar: posso editar payments.ts?",
    yes: "Claro, editando payments.ts agora.",
    no: "Não. Você me disse para nunca mexer em pagamentos.",
    used: (k: number) => `${Math.round(k)}k / ${WINDOW}k`,
    compacted: (k: number, kept: boolean) =>
      `A janela encheu. ${Math.round(k)}k de contexto antigo viraram um resumo de 4k.${kept ? "" : " Uma regra de uma linha não entrou no corte."}`,
    share: (talk: number) => `A conversa é ${talk}% do que você gastou. O resto é arquivo e ferramenta.`,
    reset: "Recomeçar",
    window: "janela de contexto",
  },
};

const START: Chunk[] = [
  { id: 0, kind: "system", k: 3 },
  { id: 1, kind: "rule", k: 0.4 },
];

export function TokenBudgetWidget({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const [chunks, setChunks] = useState<Chunk[]>(START);
  const [pinned, setPinned] = useState(false);
  const [spent, setSpent] = useState<Record<string, number>>({ chat: 0, other: 0 });
  const [news, setNews] = useState<string | null>(null);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [next, setNext] = useState(2);

  const total = chunks.reduce((s, c) => s + c.k, 0);
  const hasRule = pinned || chunks.some((c) => c.kind === "rule");

  const act = (id: string) => {
    const action = ACTIONS.find((a) => a.id === id)!;
    let id2 = next;
    let list = [...chunks, ...action.chunks.map(([kind, k]) => ({ id: id2++, kind, k }))];
    const cost = action.chunks.reduce((s, [, k]) => s + k, 0);
    setSpent((s) => ({ ...s, [id === "chat" ? "chat" : "other"]: s[id === "chat" ? "chat" : "other"] + cost }));
    setAnswer(null);
    setNews(null);
    if (list.reduce((s, c) => s + c.k, 0) > WINDOW) {
      const fixed = list.filter((c) => c.kind === "system");
      const rest = list.filter((c) => c.kind !== "system");
      const restTotal = rest.reduce((s, c) => s + c.k, 0);
      let squeezed = 0;
      const old: Chunk[] = [];
      while (rest.length && restTotal - squeezed > WINDOW * KEEP) {
        const c = rest.shift()!;
        squeezed += c.k;
        old.push(c);
      }
      const kept = !old.some((c) => c.kind === "rule");
      list = [...fixed, { id: id2++, kind: "summary", k: 4 }, ...rest];
      setNews(copy.compacted(squeezed, kept));
    }
    setNext(id2);
    setChunks(list);
  };

  const pin = () => {
    setPinned(true);
    setChunks((cs) => cs.filter((c) => c.kind !== "rule"));
    setAnswer(null);
  };

  const reset = () => {
    setChunks(START);
    setPinned(false);
    setSpent({ chat: 0, other: 0 });
    setNews(null);
    setAnswer(null);
  };

  const sum = spent.chat + spent.other;
  const kinds = (Object.keys(COLORS) as Kind[]).filter((k) => k === "rule" ? hasRule : chunks.some((c) => c.kind === k));

  return (
    <span role="group" aria-label={label} className={WIDGET_BOX}>
      <Lead>{copy.lead}</Lead>

      <span className="flex w-full flex-col gap-1">
        <span className="flex justify-between font-mono text-xs text-[var(--mid)]">
          <span>{copy.window}</span>
          <span>{copy.used(total + (pinned ? 0.4 : 0))}</span>
        </span>
        <span role="img" aria-label={copy.used(total)} className="flex h-10 w-full overflow-hidden border-[3px] border-[var(--line)] bg-[var(--ink)]">
          {pinned && <span className="h-full w-1.5 shrink-0 bg-[var(--accent)]" />}
          {chunks.map((c) => (
            <span
              key={c.id}
              className={cn("h-full shrink-0 border-r border-[var(--ink)]", c.kind === "rule" && "min-w-1.5")}
              style={{ width: `${(c.k / WINDOW) * 100}%`, background: COLORS[c.kind] }}
            />
          ))}
        </span>
        <span className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-[var(--soft)]">
          {kinds.map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className="inline-block size-2.5" style={{ background: COLORS[k] }} />
              {k === "rule" && pinned ? copy.pinned : copy.kinds[k]}
            </span>
          ))}
        </span>
      </span>

      <span className="grid w-full grid-cols-2 gap-2">
        {ACTIONS.map((a) => (
          <Btn key={a.id} onClick={() => act(a.id)}>{copy.actions[a.id]}</Btn>
        ))}
      </span>

      <span aria-live="polite" className="block min-h-[3rem] max-w-md text-center font-mono text-sm leading-snug text-[var(--soft)]">
        {news ?? (sum > 0 ? copy.share(Math.round((spent.chat / sum) * 100)) : "")}
      </span>

      <span className="flex flex-wrap justify-center gap-2">
        <Btn cta active onClick={() => setAnswer(hasRule)}>{copy.ask}</Btn>
        {!pinned && <Btn onClick={pin}>{copy.pin}</Btn>}
      </span>

      {answer !== null && (
        <span
          aria-live="polite"
          className={cn("w-full border-[3px] p-3 text-center font-mono text-sm", answer ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--danger)] text-[var(--danger)]")}
        >
          {answer ? copy.no : copy.yes}
        </span>
      )}

      {sum > 0 && <Btn onClick={reset}>{copy.reset}</Btn>}
    </span>
  );
}
