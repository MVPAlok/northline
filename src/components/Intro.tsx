import { useEffect, useRef, useState } from "react";

const BOARD: [string, string][] = [
  ["Summit", "2,940 m"],
  ["New snow", "32 cm"],
  ["Base", "186 cm"],
  ["Air", "\u22126 \u00b0C"],
  ["Wind", "NW 14 km/h"],
  ["Visibility", "Clear"],
];
const GLYPHS = "0123456789ABCDEFGHKLMNPRSTVW\u2212\u00b0,./ ";

/**
 * While the film loads: the lift-station board, its numbers flicking into place as the frames arrive.
 * When the mountain is ready, a gust of snow takes the board away.
 */
export function Intro({ progress, ready }: { progress: number; ready: boolean }) {
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const cells = useRef<(HTMLSpanElement | null)[]>([]);
  const t0 = useRef(performance.now());

  useEffect(() => {
    document.documentElement.dataset.lock = "1";
    document.documentElement.style.overflow = "hidden";
    return () => { delete document.documentElement.dataset.lock; document.documentElement.style.overflow = ""; };
  }, []);

  // flick the values: each row settles once loading passes its share
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      BOARD.forEach(([, v], i) => {
        const el = cells.current[i];
        if (!el) return;
        const settle = ready || progress > (i + 1) / (BOARD.length + 1);
        el.textContent = settle ? v : v.split("").map((c) => (c === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
      });
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [progress, ready]);

  useEffect(() => {
    if (!ready) return;
    const wait = Math.max(500, 1700 - (performance.now() - t0.current));
    const a = window.setTimeout(() => {
      setLeaving(true);
      delete document.documentElement.dataset.lock;
      document.documentElement.style.overflow = "";
      window.scrollTo(0, 0);
    }, wait);
    const b = window.setTimeout(() => setGone(true), wait + 1300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [ready]);

  if (gone) return null;
  return (
    <div className={`intro ${leaving ? "is-leaving" : ""}`} role="status" aria-label={ready ? "The mountain is open" : `Loading the run, ${Math.round(progress * 100)} percent`}>
      <div className="intro__board">
        <p className="intro__name">Northline · North face</p>
        <dl className="intro__rows">
          {BOARD.map(([k, v], i) => (
            <div key={k} className="intro__row">
              <dt>{k}</dt>
              <dd ref={(el) => void (cells.current[i] = el)}>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="intro__state">
          <span>{ready ? "Lifts open" : "Opening the mountain"}</span>
          <span>{String(Math.round(progress * 100)).padStart(3, "\u2007")}%</span>
        </p>
        <span className="intro__fill" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      </div>
    </div>
  );
}
