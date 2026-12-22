import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

const READ_LINE = 0.6;
const PROSE = ".blog-prose";
const HIGHLIGHT = "philosopher-name";
const LEAVING_HIGHLIGHT = "philosopher-name-leaving";
const HIGHLIGHT_FADE_MS = 450;

type Branch = { y: number; side: -1 | 0 | 1; en: string[]; pt: string[] };

const STOPS: { branch: Branch; en: { phrase: string; label: string; brief: string }; pt: { phrase: string; label: string; brief: string } }[] = [
  {
    branch: { y: 140, side: -1, en: ["physics", "biology", "logic"], pt: ["física", "biologia", "lógica"] },
    en: {
      phrase: "Aristotle (4th century BC)",
      label: "4th century BC",
      brief: "Philosophy asks what motion is",
    },
    pt: {
      phrase: "Aristóteles (século IV a.C.)",
      label: "Século IV a.C.",
      brief: "A filosofia pergunta o que é o movimento",
    },
  },
  {
    branch: { y: 120, side: 1, en: ["science"], pt: ["ciência"] },
    en: {
      phrase: "Francis Bacon (16th–17th centuries)",
      label: "16th–17th centuries",
      brief: "Philosophy brings science to life",
    },
    pt: {
      phrase: "Francis Bacon (séculos XVI–XVII)",
      label: "Séculos XVI–XVII",
      brief: "A filosofia dá vida à ciência",
    },
  },
  {
    branch: { y: 100, side: -1, en: ["calculus"], pt: ["cálculo"] },
    en: {
      phrase: "Leibniz (17th–18th centuries)",
      label: "17th–18th centuries",
      brief: "Philosophy dreams of calculating arguments",
    },
    pt: {
      phrase: "Leibniz (séculos XVII–XVIII)",
      label: "Séculos XVII–XVIII",
      brief: "A filosofia sonha em calcular argumentos",
    },
  },
  {
    branch: { y: 80, side: 1, en: ["formal logic"], pt: ["lógica formal"] },
    en: {
      phrase: "Frege (19th–20th centuries)",
      label: "19th–20th centuries",
      brief: "Philosophy splits form from meaning",
    },
    pt: {
      phrase: "Frege (séculos XIX–XX)",
      label: "Séculos XIX–XX",
      brief: "A filosofia separa forma de sentido",
    },
  },
  {
    branch: { y: 60, side: -1, en: ["algebra"], pt: ["álgebra"] },
    en: {
      phrase: "Boole (19th century)",
      label: "19th century",
      brief: "Logic becomes algebra",
    },
    pt: {
      phrase: "Boole (século XIX)",
      label: "Século XIX",
      brief: "A lógica vira álgebra",
    },
  },
  {
    branch: { y: 30, side: 0, en: ["computing"], pt: ["computação"] },
    en: {
      phrase: "Claude Shannon",
      label: "20th–21st centuries",
      brief: "Logic becomes circuits",
    },
    pt: {
      phrase: "Claude Shannon",
      label: "Séculos XX–XXI",
      brief: "A lógica vira circuito",
    },
  },
];

const COPY = {
  en: { end: "So, yes, Computer Science", root: "philosophy" },
  pt: { end: "Então, sim, a Ciência da Computação", root: "filosofia" },
};

const fadeColor = (root: Element, property: string, from: string, to: string) =>
  root.animate([{ [property]: from }, { [property]: to }], {
    duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : HIGHLIGHT_FADE_MS,
    easing: "ease-in-out",
    fill: "forwards",
  });

const findPhrase = (root: Element, phrase: string) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const start = node.textContent?.indexOf(phrase) ?? -1;
    if (start >= 0) {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + phrase.length);
      return range;
    }
  }
  return null;
};

export function ScienceTree({ content }: { content: string }) {
  const { lang } = useLanguage();
  const [view, setView] = useState({ index: 0, visible: false });
  const ranges = useRef<(Range | null)[]>([]);

  useEffect(() => {
    const root = document.querySelector(PROSE);
    if (!root) return;
    const end = findPhrase(root, COPY[lang].end);
    ranges.current = STOPS.map((stop) => findPhrase(root, stop[lang].phrase));

    if (import.meta.env.DEV) {
      [COPY[lang].end, ...STOPS.map((stop) => stop[lang].phrase)]
        .filter((phrase) => !findPhrase(root, phrase))
        .forEach((phrase) => console.warn(`ScienceTree: phrase not found in post: "${phrase}"`));
    }

    if (!end) return;

    const measure = () => {
      const line = window.innerHeight * READ_LINE;
      const passed = ranges.current.reduce(
        (last, range, i) => (range && range.getBoundingClientRect().top <= line ? i : last),
        -1,
      );
      const visible = passed >= 0 && end.getBoundingClientRect().top > line;

      setView((current) =>
        !visible
          ? current.visible ? { ...current, visible: false } : current
          : current.visible && current.index === passed ? current : { index: passed, visible: true },
      );
    };

    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [lang, content]);

  useEffect(() => {
    const range = view.visible ? ranges.current[view.index] : null;
    const root = document.querySelector(PROSE);
    if (!range || !root || !("highlights" in CSS)) return;

    CSS.highlights.set(HIGHLIGHT, new Highlight(range));
    fadeColor(root, "--philosopher-name-bg", "transparent", "var(--accent-dark)");

    return () => {
      const leaving = new Highlight(range);
      const currentColor = getComputedStyle(root).getPropertyValue("--philosopher-name-bg");
      CSS.highlights.delete(HIGHLIGHT);
      CSS.highlights.set(LEAVING_HIGHLIGHT, leaving);
      fadeColor(root, "--philosopher-name-leaving-bg", currentColor, "transparent").onfinish = () => {
        if (CSS.highlights.get(LEAVING_HIGHLIGHT) === leaving) CSS.highlights.delete(LEAVING_HIGHLIGHT);
      };
    };
  }, [view, lang, content]);

  const stop = STOPS[view.index];
  const { label, brief } = stop[lang];

  return (
    <aside
      aria-label={label}
      className={cn(
        "z-40 border-2 border-[var(--accent)] bg-[var(--ink-2)] px-3 py-2.5 font-mono lg:mt-6",
        "pointer-events-none transition-[opacity,visibility] duration-[180ms] ease-[steps(3)]",
        "esc-treebar",
        view.visible ? "visible opacity-100" : "invisible opacity-0",
      )}
    >
      <strong className="block font-['League_Spartan',sans-serif] text-base leading-tight font-bold text-[var(--bone)]">
        {label}
      </strong>
      <svg viewBox="0 0 228 172" aria-hidden="true" className="esc-tree mt-1 block w-full" shapeRendering="crispEdges">
        <rect x={112} y={30} width={4} height={122} fill="var(--mid)" />
        <rect x={90} y={150} width={48} height={4} fill="var(--mid)" />
        <text x={114} y={168} textAnchor="middle" fontSize={12} fontFamily="var(--mono)" fill="var(--soft)">{COPY[lang].root}</text>
        {STOPS.slice(0, view.index + 1).map(({ branch: br }, i) => {
          const now = i === view.index;
          const c = now ? "var(--accent)" : "var(--line)";
          const t = now ? "var(--accent-hi)" : "var(--soft)";
          const leaves = br[lang];
          if (br.side === 0) {
            return (
              <g key={i}>
                <rect x={104} y={br.y - 4} width={20} height={4} fill={c} />
                <rect x={108} y={br.y - 8} width={12} height={4} fill={c} />
                <text x={114} y={br.y - 12} textAnchor="middle" fontSize={12} fontFamily="var(--mono)" fill={t}>{leaves[0]}</text>
              </g>
            );
          }
          const left = br.side < 0;
          const x0 = left ? 96 : 116;
          return (
            <g key={i}>
              <rect x={x0} y={br.y} width={16} height={3} fill={c} />
              <rect x={left ? x0 : x0 + 13} y={br.y - 6} width={3} height={6} fill={c} />
              {leaves.map((leaf, k) => (
                <text key={leaf} x={left ? 92 : 136} y={br.y + 4 - (leaves.length - 1 - k) * 13} textAnchor={left ? "end" : "start"} fontSize={12} fontFamily="var(--mono)" fill={t}>{leaf}</text>
              ))}
            </g>
          );
        })}
      </svg>
      <p className="mt-1.5 text-xs leading-snug text-[var(--bone)]">{brief}</p>
    </aside>
  );
}
