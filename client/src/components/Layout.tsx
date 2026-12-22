import { ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { blogPosts } from "@/lib/blog/metadata";
import { cvUrl, projects, socialLinks } from "@/lib/data";
import { slugify } from "@/lib/utils";
import { Sprite, MARK, CUBE, POLY_PAL, POLY_PAL_ACCENT } from "@/components/escher/sprites";
import { BackToTop } from "@/components/blog/BackToTop";

interface LayoutProps {
  children: ReactNode;
}

const LINKS = [
  { href: "/bio", label: "Bio" },
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

function TopNav() {
  const [location] = useLocation();
  return (
    <header className="esc-topnav">
      <Link href="/" className="brand" aria-label="Walter Andrade, home">
        <Sprite map={MARK} palette={POLY_PAL} scale={1} className="mark" />
        <span className="full">WALTER ANDRADE</span>
        <span className="short">WA</span>
      </Link>
      <nav aria-label="Main">
        {LINKS.map((l) => {
          const active = location === l.href || location.startsWith(`${l.href}/`);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={active ? "on" : ""}
              aria-current={active ? "page" : undefined}
            >
              {l.label}
            </Link>
          );
        })}
        <a className="cv" href={cvUrl} download aria-label="Download CV (PDF)">CV</a>
      </nav>
    </header>
  );
}

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

// The cube in the corner: a small reward for whoever clicks it, never a
// second copy of the top bar.
function GemNav() {
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };
  const items = [
    { label: "A random essay", run: () => go(`/blog/${pick(blogPosts).slug}`) },
    { label: "A random construction", run: () => go(`/projects#${slugify(pick(projects).title)}`) },
    { label: "Flip the Necker cube", run: () => go("/bio") },
  ];

  return (
    <div className="esc-gemnav" ref={box}>
      {open && (
        <div className="menu" role="group" aria-label="Detours">
          <p>You found the cube. Take a detour:</p>
          {items.map((item, i) => (
            <button key={item.label} type="button" style={{ animationDelay: `${i * 60}ms` }} onClick={item.run}>
              {item.label}
            </button>
          ))}
        </div>
      )}
      <button className="gem" aria-expanded={open} aria-label="Detours" onClick={() => setOpen(!open)}>
        <Sprite map={CUBE} palette={open ? POLY_PAL : POLY_PAL_ACCENT} scale={2} />
      </button>
    </div>
  );
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const CELL = 6;
const FRAMES = 10;

// A new page arrives through an ordered dither: the old ink breaks up in a
// Bayer pattern, a verdigris edge running ahead of it.
function PageDissolve() {
  const [location] = useLocation();
  const ref = useRef<HTMLCanvasElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const w = Math.ceil(window.innerWidth / CELL);
    const h = Math.ceil(window.innerHeight / CELL);
    canvas.width = w;
    canvas.height = h;
    const styles = getComputedStyle(canvas);
    const ink = styles.getPropertyValue("--ink").trim();
    const edge = styles.getPropertyValue("--accent").trim();
    let f = 0;
    const draw = () => {
      const t = 1 - f / FRAMES;
      ctx.clearRect(0, 0, w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const b = BAYER[(y & 3) * 4 + (x & 3)];
          const lean = (x / w + (h - y) / h) * 0.06;
          if (b + lean < t) ctx.fillStyle = ink;
          else if (b + lean < t + 0.05) ctx.fillStyle = edge;
          else continue;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    };
    canvas.style.display = "block";
    draw();
    const timer = window.setInterval(() => {
      f += 1;
      draw();
      if (f > FRAMES) {
        window.clearInterval(timer);
        canvas.style.display = "none";
      }
    }, 1000 / 30);
    return () => {
      window.clearInterval(timer);
      canvas.style.display = "none";
    };
  }, [location]);

  return <canvas ref={ref} className="esc-dissolve" aria-hidden="true" />;
}

function useRouteReset(main: React.RefObject<HTMLElement | null>) {
  const [location] = useLocation();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [location, main]);
}

export function Layout({ children }: LayoutProps) {
  const main = useRef<HTMLElement>(null);
  useRouteReset(main);

  return (
    <div className="esc">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[var(--accent)] focus:text-[var(--ink)]"
      >
        Skip to main content
      </a>

      <TopNav />
      <GemNav />
      <PageDissolve />

      <main id="main-content" ref={main} tabIndex={-1}>{children}</main>
      <BackToTop />

      <footer className="esc-footer">
        <p className="quote">Impossible objects, shippable software. {import.meta.env.VITE_BUILD_YEAR}.</p>
        <nav aria-label="Elsewhere">
          <a href={`mailto:${socialLinks.email}`}>Email</a>
          <a href={`https://github.com/${socialLinks.github.replace("@", "")}`} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={`https://linkedin.com${socialLinks.linkedin}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </nav>
      </footer>
    </div>
  );
}
