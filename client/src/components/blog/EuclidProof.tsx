import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { WIDGET_BOX } from "./widgetBox";
import { Btn, Lead } from "./widgetParts";
import { cn } from "@/lib/utils";

// Euclid, Elements I.1: an equilateral triangle on a given segment, one step
// at a time, each step citing what licenses it. Tamper with one step and
// every step that rested on it turns red. Step 4 carries Euclid's famous gap.

const A = { x: 90, y: 130 };
const B = { x: 170, y: 130 };
const R = 80;

const meet = (rb: number) => {
  const x = (R * R + R * R - rb * rb) / (2 * R);
  return { x: A.x + x, y: A.y - Math.sqrt(R * R - x * x) };
};

const COPY = {
  en: {
    lead: "Elements, Book I, Proposition 1: on a given segment, build an equilateral triangle. Step through it.",
    steps: [
      { text: "Let AB be the given segment.", why: "Given", detail: "The one thing we start with." },
      { text: "Draw the circle with centre A through B.", why: "Postulate 3", detail: "A circle may be drawn with any centre and radius." },
      { text: "Draw the circle with centre B through A.", why: "Postulate 3", detail: "Same postulate, other centre." },
      { text: "Let C be a point where the circles meet.", why: "Gap!", detail: "Euclid never proves the circles meet. It took until Hilbert, 1899, to add an axiom that guarantees it. Certainty has holes you only see when you look this closely." },
      { text: "Draw the segments CA and CB.", why: "Postulate 1", detail: "A straight line may be drawn between any two points." },
      { text: "CA = AB, both radii of circle A.", why: "Definition 15", detail: "All radii of a circle are equal." },
      { text: "CB = BA, both radii of circle B.", why: "Definition 15", detail: "All radii of a circle are equal." },
      { text: "So CA = CB = AB. The triangle is equilateral. ∎", why: "Common notion 1", detail: "Things equal to the same thing are equal to each other." },
    ],
    tampered: { text: "Draw the circle with centre B, half as wide.", why: "Postulate 3", detail: "Still a legal circle. Watch what it does downstream." },
    next: "Next step",
    back: "Back",
    tamper: "Tamper with step 3",
    restore: "Restore step 3",
    broken: (n: number) => `Step 3 changed, and ${n} later ${n === 1 ? "step rests" : "steps rest"} on it. The proof falls from there down.`,
    whole: "Every line rests only on the lines above it. That is the certainty philosophers envied.",
    why: "why?",
  },
  pt: {
    lead: "Elementos, Livro I, Proposição 1: sobre um segmento dado, construir um triângulo equilátero. Avance passo a passo.",
    steps: [
      { text: "Seja AB o segmento dado.", why: "Dado", detail: "A única coisa com que começamos." },
      { text: "Trace o círculo de centro A passando por B.", why: "Postulado 3", detail: "Pode-se traçar um círculo com qualquer centro e raio." },
      { text: "Trace o círculo de centro B passando por A.", why: "Postulado 3", detail: "O mesmo postulado, outro centro." },
      { text: "Seja C um ponto onde os círculos se cruzam.", why: "Lacuna!", detail: "Euclides nunca prova que os círculos se cruzam. Só em 1899 Hilbert acrescentou um axioma que garante isso. A certeza tem furos que só aparecem quando se olha assim de perto." },
      { text: "Trace os segmentos CA e CB.", why: "Postulado 1", detail: "Pode-se traçar uma reta entre dois pontos quaisquer." },
      { text: "CA = AB, ambos raios do círculo A.", why: "Definição 15", detail: "Todos os raios de um círculo são iguais." },
      { text: "CB = BA, ambos raios do círculo B.", why: "Definição 15", detail: "Todos os raios de um círculo são iguais." },
      { text: "Logo CA = CB = AB. O triângulo é equilátero. ∎", why: "Noção comum 1", detail: "Coisas iguais a uma mesma coisa são iguais entre si." },
    ],
    tampered: { text: "Trace o círculo de centro B, com metade da largura.", why: "Postulado 3", detail: "Ainda é um círculo legal. Veja o que ele faz mais adiante." },
    next: "Próximo passo",
    back: "Voltar",
    tamper: "Adulterar o passo 3",
    restore: "Restaurar o passo 3",
    broken: (n: number) => `O passo 3 mudou, e ${n} ${n === 1 ? "passo depende" : "passos dependem"} dele. A prova cai dali para baixo.`,
    whole: "Cada linha depende só das linhas acima dela. Essa é a certeza que os filósofos invejavam.",
    why: "por quê?",
  },
};

export function EuclidProof({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const [step, setStep] = useState(0);
  const [tampered, setTampered] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  const rb = tampered ? R / 2 : R;
  const C = meet(rb);
  const steps = copy.steps.map((s, i) => (i === 2 && tampered ? copy.tampered : s));
  // with a smaller circle B, CB = BA is false, and the conclusion rests on it
  const failed = new Set(tampered ? [6, 7] : []);
  const shown = (i: number) => i <= step;
  const done = step === steps.length - 1;

  return (
    <span role="group" aria-label={label} className={WIDGET_BOX}>
      <Lead>{copy.lead}</Lead>

      <svg viewBox="0 36 260 184" className="w-full max-w-[360px]" role="img" aria-label={steps.slice(0, step + 1).map((s) => s.text).join(" ")}>
        {shown(1) && <circle cx={A.x} cy={A.y} r={R} fill="none" stroke="var(--line)" strokeWidth={2} />}
        {shown(2) && <circle cx={B.x} cy={B.y} r={rb} fill="none" stroke={tampered ? "var(--danger)" : "var(--line)"} strokeWidth={2} />}
        {shown(4) && (
          <>
            <path d={`M${A.x} ${A.y} L${C.x} ${C.y} L${B.x} ${B.y}`} fill={done && !tampered ? "var(--accent-dark)" : "none"} stroke="var(--accent)" strokeWidth={3} />
          </>
        )}
        {shown(5) && <text x={(A.x + C.x) / 2 - 16} y={(A.y + C.y) / 2} fontSize={12} fontFamily="var(--mono)" fill="var(--accent-hi)">=</text>}
        {shown(6) && <text x={(B.x + C.x) / 2 + 6} y={(B.y + C.y) / 2} fontSize={12} fontFamily="var(--mono)" fill={tampered ? "var(--danger)" : "var(--accent-hi)"}>{tampered ? "≠" : "="}</text>}
        <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="var(--bone)" strokeWidth={3} />
        {[["A", A, -14, 16], ["B", B, 6, 16], ...(shown(3) ? [["C", C, -4, -8] as const] : [])].map(([n, p, dx, dy]) => (
          <g key={n as string}>
            <rect x={(p as typeof A).x - 3} y={(p as typeof A).y - 3} width={6} height={6} fill={n === "C" && shown(3) && !shown(4) ? "var(--danger)" : "var(--bone)"} />
            <text x={(p as typeof A).x + (dx as number)} y={(p as typeof A).y + (dy as number)} fontSize={13} fontFamily="var(--mono)" fill="var(--bone)">{n as string}</text>
          </g>
        ))}
      </svg>

      <span className="flex w-full flex-col gap-1">
        {steps.map((s, i) => {
          if (!shown(i)) return null;
          const bad = failed.has(i);
          const gap = i === 3;
          return (
            <span key={i} className={cn("border-l-[3px] bg-[var(--ink)] px-3 py-2 font-mono text-sm", bad ? "border-[var(--danger)]" : i === step ? "border-[var(--accent)]" : "border-[var(--dark)]")}>
              <span className="flex items-start justify-between gap-3">
                <span className={cn(bad ? "text-[var(--danger)] line-through" : "text-[var(--bone)]")}>{i + 1}. {s.text}</span>
                <button
                  type="button"
                  aria-expanded={open === i}
                  onClick={() => setOpen(open === i ? null : i)}
                  className={cn("shrink-0 cursor-pointer border-2 px-1.5 text-xs", gap ? "border-[var(--danger)] text-[var(--danger)]" : "border-[var(--line)] text-[var(--soft)] hover:border-[var(--bone)]")}
                >
                  {s.why} · {copy.why}
                </button>
              </span>
              {open === i && <span className="mt-1 block text-xs leading-snug text-[var(--soft)]">{s.detail}</span>}
            </span>
          );
        })}
      </span>

      <span aria-live="polite" className="block min-h-[2.5rem] max-w-md text-center font-mono text-sm leading-snug text-[var(--soft)]">
        {tampered && step >= 6 ? copy.broken(failed.size) : done ? copy.whole : ""}
      </span>

      <span className="flex flex-wrap justify-center gap-2">
        <Btn onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="disabled:opacity-40">{copy.back}</Btn>
        {!done && <Btn cta active onClick={() => setStep((s) => s + 1)}>{copy.next}</Btn>}
        {step >= 2 && (
          <Btn onClick={() => setTampered((t) => !t)} className={tampered ? "border-[var(--danger)]" : undefined}>
            {tampered ? copy.restore : copy.tamper}
          </Btn>
        )}
      </span>
    </span>
  );
}
