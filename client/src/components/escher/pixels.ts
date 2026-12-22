export const still = () => typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ordered 4×4 dither thresholds in (0, 1)
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// palette entries starting with "--" resolve against the page's CSS vars,
// so sprites follow the active theme
export const resolver = (el: Element) => {
  const styles = getComputedStyle(el);
  return (c: string) => (c.startsWith("--") ? styles.getPropertyValue(c).trim() || "#f0f" : c);
};
