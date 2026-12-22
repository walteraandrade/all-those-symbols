import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { WIDGET_BOX } from "./widgetBox";
import { Btn, Lead } from "./widgetParts";
import { cn } from "@/lib/utils";

// Frege's split between syntax and meaning, tried by hand: pick an argument
// form, swap the words for anything at all, and the truth table's verdict
// does not move. Invalid forms show the row that breaks them.

type Row = { a: boolean; b: boolean };
type Form = {
  id: string;
  minor: (r: Row) => boolean;
  conclusion: (r: Row) => boolean;
  symbols: [string, string, string];
};

const ROWS: Row[] = [
  { a: true, b: true },
  { a: true, b: false },
  { a: false, b: true },
  { a: false, b: false },
];
const implies = ({ a, b }: Row) => !a || b;

const FORMS: Form[] = [
  { id: "mp", minor: (r) => r.a, conclusion: (r) => r.b, symbols: ["A → B", "A", "B"] },
  { id: "ac", minor: (r) => r.b, conclusion: (r) => r.a, symbols: ["A → B", "B", "A"] },
  { id: "mt", minor: (r) => !r.b, conclusion: (r) => !r.a, symbols: ["A → B", "¬B", "¬A"] },
  { id: "da", minor: (r) => !r.a, conclusion: (r) => !r.b, symbols: ["A → B", "¬A", "¬B"] },
];

type Pair = { a: string; b: string; notA: string; notB: string };

const COPY = {
  en: {
    lead: "Pick a form. Then swap the words for anything and watch the verdict.",
    forms: { mp: "Modus ponens", ac: "Affirming the consequent", mt: "Modus tollens", da: "Denying the antecedent" } as Record<string, string>,
    swap: "Swap the words",
    pairs: [
      { a: "it rains", b: "the street is wet", notA: "it does not rain", notB: "the street is not wet" },
      { a: "the switch flips", b: "the light turns on", notA: "the switch does not flip", notB: "the light does not turn on" },
      { a: "the glorb tinkles", b: "the fraz jumps", notA: "the glorb does not tinkle", notB: "the fraz does not jump" },
      { a: "Socrates is a fish", b: "the moon is cheese", notA: "Socrates is not a fish", notB: "the moon is not cheese" },
    ] as Pair[],
    sentence: (s: string) => s.charAt(0).toUpperCase() + s.slice(1) + ".",
    ifThen: (p: Pair) => `If ${p.a}, then ${p.b}.`,
    therefore: "Therefore,",
    valid: "valid",
    invalid: "invalid",
    table: "Every way A and B could be",
    premises: "premises",
    conclusion: "conclusion",
    counter: (p: Pair, r: Row) =>
      `Counterexample: ${r.a ? p.a : p.notA} and ${r.b ? p.b : p.notB}. Both premises hold and the conclusion fails.`,
    holds: "In every row where both premises are true, the conclusion is true too.",
    tried: (n: number) => (n > 1 ? `${n} different contents, one form, one verdict. Validity lives in the form.` : "Now swap the words."),
  },
  pt: {
    lead: "Escolha uma forma. Depois troque as palavras por qualquer coisa e veja o veredito.",
    forms: { mp: "Modus ponens", ac: "Afirmar o consequente", mt: "Modus tollens", da: "Negar o antecedente" } as Record<string, string>,
    swap: "Trocar as palavras",
    pairs: [
      { a: "chove", b: "a rua fica molhada", notA: "não chove", notB: "a rua não fica molhada" },
      { a: "o interruptor vira", b: "a luz acende", notA: "o interruptor não vira", notB: "a luz não acende" },
      { a: "o glorb tilinta", b: "o fraz pula", notA: "o glorb não tilinta", notB: "o fraz não pula" },
      { a: "Sócrates é um peixe", b: "a lua é de queijo", notA: "Sócrates não é um peixe", notB: "a lua não é de queijo" },
    ] as Pair[],
    sentence: (s: string) => s.charAt(0).toUpperCase() + s.slice(1) + ".",
    ifThen: (p: Pair) => `Se ${p.a}, então ${p.b}.`,
    therefore: "Logo,",
    valid: "válido",
    invalid: "inválido",
    table: "Todos os jeitos que A e B podem ser",
    premises: "premissas",
    conclusion: "conclusão",
    counter: (p: Pair, r: Row) =>
      `Contraexemplo: ${r.a ? p.a : p.notA} e ${r.b ? p.b : p.notB}. As duas premissas valem e a conclusão falha.`,
    holds: "Em toda linha em que as duas premissas são verdadeiras, a conclusão também é.",
    tried: (n: number) => (n > 1 ? `${n} conteúdos diferentes, uma forma, um veredito. A validade mora na forma.` : "Agora troque as palavras."),
  },
};

const T = ({ v }: { v: boolean }) => <span className={v ? "text-[var(--bone)]" : "text-[var(--mid)]"}>{v ? "T" : "F"}</span>;

export function ValidityWidget({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const [formId, setFormId] = useState("mp");
  const [pair, setPair] = useState(0);
  const [seen, setSeen] = useState(() => new Set([0]));

  const form = FORMS.find((f) => f.id === formId)!;
  const p = copy.pairs[pair];
  const phrase = (s: string) => ({ A: p.a, B: p.b, "¬A": p.notA, "¬B": p.notB })[s] ?? s;
  const live = ROWS.map((r) => ({ r, premises: implies(r) && form.minor(r), conclusion: form.conclusion(r) }));
  const broken = live.find((x) => x.premises && !x.conclusion);

  const swap = () => {
    const next = (pair + 1) % copy.pairs.length;
    setPair(next);
    setSeen((s) => new Set(s).add(next));
  };

  return (
    <span role="group" aria-label={label} className={WIDGET_BOX}>
      <Lead>{copy.lead}</Lead>

      <span role="radiogroup" aria-label="Form" className="flex flex-wrap justify-center gap-2">
        {FORMS.map((f) => (
          <Btn key={f.id} role="radio" aria-checked={f.id === formId} active={f.id === formId} onClick={() => setFormId(f.id)}>
            {copy.forms[f.id]}
          </Btn>
        ))}
      </span>

      <span className="grid w-full grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-[3px] border-[var(--dark)] bg-[var(--ink)] p-4 font-mono text-sm leading-snug">
        <span aria-live="polite" className="text-[var(--bone)]">{copy.ifThen(p)}</span>
        <span className="text-[var(--accent)]">{form.symbols[0]}</span>
        <span className="text-[var(--bone)]">{copy.sentence(phrase(form.symbols[1]))}</span>
        <span className="text-[var(--accent)]">{form.symbols[1]}</span>
        <span className="col-span-2 mt-1 border-t-2 border-[var(--dark)]" />
        <span className="text-[var(--bone)]">{copy.therefore} {phrase(form.symbols[2])}.</span>
        <span className="text-[var(--accent)]">∴ {form.symbols[2]}</span>
        <span className="col-span-2 mt-2 flex items-center justify-between gap-2">
          <Btn onClick={swap}>{copy.swap}</Btn>
          <span
            className={cn(
              "inline-block -rotate-3 border-[3px] px-2 py-0.5 font-['League_Spartan',sans-serif] text-sm font-bold uppercase tracking-wider",
              broken ? "border-[var(--danger)] text-[var(--danger)]" : "border-[var(--accent)] text-[var(--accent)]",
            )}
          >
            {broken ? copy.invalid : copy.valid}
          </span>
        </span>
      </span>

      <span className="w-full">
        <span className="mb-1 block text-center font-mono text-xs uppercase tracking-wider text-[var(--mid)]">{copy.table}</span>
        <span role="table" className="grid w-full grid-cols-[repeat(5,1fr)] border-[3px] border-[var(--dark)] text-center font-mono text-sm">
          <span role="row" className="contents">
            {["A", "B", form.symbols[0], form.symbols[1], `∴ ${form.symbols[2]}`].map((h) => (
              <span key={h} role="columnheader" className="border-b-2 border-[var(--dark)] bg-[var(--ink)] py-1 text-[var(--accent)]">{h}</span>
            ))}
          </span>
          {live.map(({ r, premises, conclusion }, i) => {
            const bad = premises && !conclusion;
            return (
              <span
                key={i}
                role="row"
                className={cn("contents", bad && "[&>*]:bg-[color-mix(in_srgb,var(--danger)_22%,transparent)]", premises && !bad && "[&>*]:bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]")}
              >
                <span role="cell" className="py-1"><T v={r.a} /></span>
                <span role="cell" className="py-1"><T v={r.b} /></span>
                <span role="cell" className="py-1"><T v={implies(r)} /></span>
                <span role="cell" className="py-1"><T v={form.minor(r)} /></span>
                <span role="cell" className={cn("py-1", bad && "font-bold")}>{bad ? <span className="text-[var(--danger)]">F</span> : <T v={conclusion} />}</span>
              </span>
            );
          })}
        </span>
      </span>

      <span aria-live="polite" className="block max-w-md text-center font-mono text-sm leading-snug text-[var(--soft)]">
        {broken ? copy.counter(p, broken.r) : copy.holds}
        <span className="mt-2 block text-[var(--bone)]">{copy.tried(seen.size)}</span>
      </span>
    </span>
  );
}
