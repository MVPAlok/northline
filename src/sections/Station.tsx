import { useEffect, useRef } from "react";
import { LIFTS } from "../content";
import { glideTo } from "../lib/smooth";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ ";
const W = 14;

/** One split-flap cell row: the letters flip through the alphabet before they settle. */
function Flap({ text, delay }: { text: string; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const target = text.toUpperCase().padEnd(W, " ").slice(0, W);
    let raf = 0, t0 = 0;
    const cells = [...el.children] as HTMLElement[];
    const run = (now: number) => {
      if (!t0) t0 = now;
      const t = now - t0 - delay;
      let done = true;
      cells.forEach((c, i) => {
        const settle = 220 + i * 45;
        if (t < settle) { done = false; c.textContent = t < 0 ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
        else c.textContent = target[i];
      });
      if (!done) raf = requestAnimationFrame(run);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { t0 = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(run); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [text, delay]);
  return <span ref={ref} className="flap" aria-hidden="true">{Array.from({ length: W }, (_, i) => <i key={i}> </i>)}</span>;
}

/** The valley station: the departure board, and the end of the line. */
export function Station() {
  return (
    <footer className="sn" data-tone="dark" data-place="Valley station" aria-label="Valley station">
      <div className="sn__board" data-tone="light">
        <div className="sn__boardHead">
          <span>Departures</span>
          <span>Valley station · 1,810 m</span>
        </div>
        <ul className="sn__rows">
          {LIFTS.map((l, i) => (
            <li key={l.line}>
              {l.to ? (
                <a href={`#${l.to}`} onClick={(e) => { const el = document.getElementById(l.to); if (el) { e.preventDefault(); glideTo(el.offsetTop); } }}>
                  <span className="sn__no">{String(i + 1).padStart(2, "0")}</span>
                  <Flap text={l.line} delay={i * 120} />
                  <span className="sr">{l.line}</span>
                  <span className="sn__status">{l.status}</span>
                </a>
              ) : (
                <span className="sn__soon">
                  <span className="sn__no">{String(i + 1).padStart(2, "0")}</span>
                  <Flap text={l.line} delay={i * 120} />
                  <span className="sr">{l.line}</span>
                  <span className="sn__status sn__status--soon">{l.status}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="sn__foot">
        <p className="sn__note">Northline is a fictional winter brand.<br />Film, design and code by Alok Yadav.</p>
        <p className="sn__social"><span>Instagram</span><span>YouTube</span><span>Journal</span><em>coming with the first snow</em></p>
        <button type="button" className="sn__up" onClick={() => glideTo(0)}>Take the lift back up</button>
      </div>
      <div className="sn__mark" aria-hidden="true">
        <span>Northline</span>
        <svg className="sn__drift" viewBox="0 0 1600 200" preserveAspectRatio="none">
          <path d="M0 90 C 120 60, 220 110, 340 80 C 470 48, 560 100, 700 70 C 840 40, 960 96, 1100 66 C 1230 40, 1340 92, 1460 62 C 1530 46, 1570 60, 1600 56 L1600 200 L0 200 Z" />
        </svg>
      </div>
    </footer>
  );
}
