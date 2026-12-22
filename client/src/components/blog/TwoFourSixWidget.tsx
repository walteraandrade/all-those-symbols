import { useState } from "react";
import { Sprite } from "@/components/escher/sprites";
import { useLanguage } from "@/contexts/LanguageContext";
import { WIDGET_BOX } from "./widgetBox";
import { Btn, Lead, Status } from "./widgetParts";
import { cn } from "@/lib/utils";

// Wason's 2-4-6 task (1960): the reader hunts a hidden rule for triples, and
// learns how many of their own tests could ever have proven them wrong.

type Triple = [number, number, number];

const SWAN = [
  ".....ww...",
  "....wwwb..",
  "....w.....",
  "....w.....",
  "w...w.....",
  "wwwwww....",
  "wwwwwww...",
  ".wwwww....",
];
const WHITE = { w: "--bone", b: "--mid" };
const BLACK = { w: "--dark", b: "--danger" };

const rule = ([a, b, c]: Triple) => a < b && b < c;

const GUESSES: { id: string; test: (t: Triple) => boolean }[] = [
  { id: "plus2", test: ([a, b, c]) => b - a === 2 && c - b === 2 && a % 2 === 0 },
  { id: "step", test: ([a, b, c]) => b - a === c - b && b > a },
  { id: "even", test: (t) => t.every((n) => n % 2 === 0) },
  { id: "sum", test: ([a, b, c]) => a + b === c },
  { id: "up", test: rule },
];

const COPY = {
  en: {
    lead: "I have a rule for triples of numbers. 2, 4, 6 follows it. Test any triples you like, then name the rule.",
    field: (i: number) => `Number ${i + 1}`,
    test: "Test",
    yes: "follows",
    no: "breaks it",
    guess: "I know the rule",
    pick: "Which rule is it?",
    guesses: {
      plus2: "Even numbers going up by 2",
      step: "Going up by the same step",
      even: "Three even numbers",
      sum: "The third is the sum of the first two",
      up: "Any three numbers in increasing order",
    } as Record<string, string>,
    right: "Right. The rule was only: increasing.",
    wrong: "Not it. The rule was only: increasing.",
    tally: (n: number, risky: number) =>
      risky === 0
        ? `You ran ${n} ${n === 1 ? "test" : "tests"}, and your idea expected every one of them to pass. None could have proven you wrong.`
        : `You ran ${n} ${n === 1 ? "test" : "tests"}. Only ${risky} of them ${risky === 1 ? "was" : "were"} one your idea expected to fail, the only kind that could have proven you wrong.`,
    swans: "White: tests your idea expected to pass. Black: tests it expected to fail.",
    caught: (t: string) => `${t} followed the rule though your idea said it would not. That test had already proven you wrong.`,
    refutes: "refutes you",
    moral: "Every white swan Europe saw was a 2, 4, 6. Nobody went looking for the triple that should break the rule.",
    empty: "No tests yet. Try a triple.",
    again: "Play again",
    log: "Your tests",
  },
  pt: {
    lead: "Tenho uma regra para trios de números. 2, 4, 6 obedece. Teste os trios que quiser e depois diga qual é a regra.",
    field: (i: number) => `Número ${i + 1}`,
    test: "Testar",
    yes: "obedece",
    no: "não obedece",
    guess: "Já sei a regra",
    pick: "Qual é a regra?",
    guesses: {
      plus2: "Pares subindo de 2 em 2",
      step: "Subindo sempre no mesmo passo",
      even: "Três números pares",
      sum: "O terceiro é a soma dos dois primeiros",
      up: "Quaisquer três números em ordem crescente",
    } as Record<string, string>,
    right: "Isso. A regra era só: crescente.",
    wrong: "Não é essa. A regra era só: crescente.",
    tally: (n: number, risky: number) =>
      risky === 0
        ? `Você fez ${n} ${n === 1 ? "teste" : "testes"}, e a sua ideia esperava que todos passassem. Nenhum podia provar que você estava errado.`
        : `Você fez ${n} ${n === 1 ? "teste" : "testes"}. Só ${risky} ${risky === 1 ? "era um que" : "eram dos que"} a sua ideia esperava que falhasse, o único tipo que podia provar que você estava errado.`,
    swans: "Brancos: testes que a sua ideia esperava que passassem. Negros: testes que ela esperava que falhassem.",
    caught: (t: string) => `${t} obedeceu à regra, mas a sua ideia dizia que não. Esse teste já tinha provado que você estava errado.`,
    refutes: "te refuta",
    moral: "Cada cisne branco que a Europa viu era um 2, 4, 6. Ninguém foi procurar o trio que devia quebrar a regra.",
    empty: "Nenhum teste ainda. Tente um trio.",
    again: "Jogar de novo",
    log: "Seus testes",
  },
};

const cell = "w-16 border-[3px] border-[var(--mid)] bg-[var(--ink)] px-2 py-2 text-center font-mono text-lg text-[var(--bone)] focus-visible:border-[var(--accent)] focus-visible:outline-none";

export function TwoFourSixWidget({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const [draft, setDraft] = useState(["8", "10", "12"]);
  const [tests, setTests] = useState<Triple[]>([[2, 4, 6]]);
  const [guess, setGuess] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  const triple = draft.map(Number) as Triple;
  const ready = draft.every((v) => v.trim() !== "" && Number.isFinite(Number(v)));
  const run = () => {
    if (!ready || guess) return;
    setTests((t) => [...t, triple]);
  };
  const own = tests.slice(1);
  const chosen = GUESSES.find((g) => g.id === guess);
  const risky = chosen ? own.filter((t) => !chosen.test(t)).length : 0;
  const missed = chosen ? own.find((t) => chosen.test(t) !== rule(t)) : undefined;

  return (
    <span role="group" aria-label={label} className={WIDGET_BOX}>
      <Lead>{copy.lead}</Lead>

      <span className="flex flex-wrap items-center justify-center gap-2">
        {draft.map((v, i) => (
          <input
            key={i}
            type="number"
            inputMode="numeric"
            aria-label={copy.field(i)}
            value={v}
            disabled={Boolean(guess)}
            onChange={(e) => setDraft((d) => d.map((x, k) => (k === i ? e.target.value : x)))}
            onKeyDown={(e) => e.key === "Enter" && run()}
            className={cell}
          />
        ))}
        <Btn cta active disabled={!ready || Boolean(guess)} onClick={run} className="disabled:opacity-40">
          {copy.test}
        </Btn>
      </span>

      <span className="flex w-full flex-col border-[3px] border-[var(--dark)] bg-[var(--ink)] p-3 font-mono text-sm">
        <span className="mb-2 text-xs uppercase tracking-wider text-[var(--mid)]">{copy.log}</span>
        <span role="log" aria-live="polite" className="flex max-h-48 flex-col gap-1 overflow-y-auto">
          {tests.map((t, i) => {
            const ok = rule(t);
            const expected = chosen ? chosen.test(t) : null;
            return (
              <span key={i} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[var(--bone)]">
                  {expected !== null && i > 0 && (
                    <Sprite map={SWAN} palette={expected ? WHITE : BLACK} scale={2} />
                  )}
                  {t.join(", ")}
                </span>
                <span className="flex items-center gap-2">
                  {expected !== null && i > 0 && expected !== ok && (
                    <span className="border-2 border-[var(--danger)] px-1 text-xs uppercase text-[var(--danger)]">{copy.refutes}</span>
                  )}
                  <span className={ok ? "text-[var(--accent)]" : "text-[var(--danger)]"}>{ok ? copy.yes : copy.no}</span>
                </span>
              </span>
            );
          })}
        </span>
      </span>

      {picking && !guess && (
        <span role="radiogroup" aria-label={copy.pick} className="flex w-full flex-col gap-2">
          <span className="text-center font-mono text-sm text-[var(--soft)]">{copy.pick}</span>
          {GUESSES.map((g) => (
            <Btn key={g.id} role="radio" aria-checked={false} onClick={() => setGuess(g.id)} className="text-left">
              {copy.guesses[g.id]}
            </Btn>
          ))}
        </span>
      )}

      {guess && (
        <span className="flex w-full flex-col gap-3 border-[3px] border-[var(--dark)] p-4 font-mono text-sm leading-snug">
          <span className={cn("font-['League_Spartan',sans-serif] text-lg font-bold", guess === "up" ? "text-[var(--accent)]" : "text-[var(--danger)]")}>
            {guess === "up" ? copy.right : copy.wrong}
          </span>
          <span className="text-[var(--bone)]">{copy.tally(own.length, risky)}</span>
          {missed && <span className="text-[var(--danger)]">{copy.caught(missed.join(", "))}</span>}
          {own.length > 0 && <span className="text-xs text-[var(--mid)]">{copy.swans}</span>}
          <span className="text-[var(--soft)]">{copy.moral}</span>
        </span>
      )}

      {own.length === 0 && <Status>{copy.empty}</Status>}

      <span className="flex flex-wrap justify-center gap-3">
        {guess ? (
          <Btn
            cta
            onClick={() => {
              setGuess(null);
              setPicking(false);
              setTests([[2, 4, 6]]);
              setDraft(["8", "10", "12"]);
            }}
          >
            {copy.again}
          </Btn>
        ) : (
          !picking && (
            <Btn disabled={own.length === 0} onClick={() => setPicking(true)} className="disabled:opacity-40">
              {copy.guess}
            </Btn>
          )
        )}
      </span>
    </span>
  );
}
