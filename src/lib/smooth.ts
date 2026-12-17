/**
 * Weighted scrolling: the wheel sets a target and the page glides to it, so the film moves like a carve,
 * not a staircase. Touch keeps the device's own momentum; keyboard, scrollbar and links still work.
 * Off for people who ask their device for reduced motion.
 */
let target = 0;
let current = 0;
let gliding = false;
let started = false;

const maxY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

export function startSmoothScroll() {
  if (started || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  started = true;
  target = current = window.scrollY;
  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || document.documentElement.dataset.lock === "1") return; // pinch-zoom, or the intro
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1;
      target = Math.min(maxY(), Math.max(0, target + e.deltaY * unit));
      if (!gliding) { gliding = true; current = window.scrollY; }
    },
    { passive: false },
  );
  // anything else that scrolls the page (keys, scrollbar, a link) resets the glide
  window.addEventListener("scroll", () => {
    if (!gliding) target = current = window.scrollY;
  }, { passive: true });
  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (gliding) {
      current += (target - current) * (1 - Math.exp(-dt * 7.5));
      if (Math.abs(target - current) < 0.4) { current = target; gliding = false; }
      window.scrollTo(0, current);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/** Glide to a y position (used by in-page links). */
export function glideTo(y: number) {
  if (!started) { window.scrollTo({ top: y, behavior: "smooth" }); return; }
  target = Math.min(maxY(), Math.max(0, y));
  if (!gliding) { gliding = true; current = window.scrollY; }
}
