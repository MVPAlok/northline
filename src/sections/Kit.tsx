import { useEffect, useRef, useState } from "react";
import { onFrame } from "../lib/scroll";
import { KIT } from "../content";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

/**
 * The kit. The film's last frame holds — then she's gone, and her gear is left lying on the snow,
 * seen from above. One piece at a time comes up, with its tag.
 */
export function Kit() {
  const ref = useRef<HTMLElement>(null);
  const mirrorRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState(-1);
  const hover = useRef(-1);

  useEffect(() => {
    const root = ref.current!, mirror = mirrorRef.current!, board = boardRef.current!;
    const mctx = mirror.getContext("2d")!;
    const pieces = [...board.querySelectorAll<HTMLElement>(".kit__piece")];
    const fit = () => {
      const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
      board.style.setProperty("--s", s.toFixed(4));
      mirror.width = Math.round(window.innerWidth * Math.min(1.5, window.devicePixelRatio || 1));
      mirror.height = Math.round(window.innerHeight * Math.min(1.5, window.devicePixelRatio || 1));
    };
    fit();
    window.addEventListener("resize", fit);
    let lastFocus = -2;
    const off = onFrame(() => {
      const r = root.getBoundingClientRect(), vh = window.innerHeight;
      const on = r.top <= 1 && r.bottom > 0;
      root.classList.toggle("is-on", on);
      if (!on) return;
      const p = clamp01(-r.top / Math.max(1, r.height - vh));
      root.style.setProperty("--kp", p.toFixed(4));
      // the film's last frame, held — copied from the hero's canvas so the hand-over is seamless
      const fade = 1 - clamp01((p - 0.04) / 0.09);
      mirror.style.opacity = fade.toFixed(3);
      if (fade > 0) {
        const film = document.querySelector<HTMLCanvasElement>(".hx__film");
        if (film) mctx.drawImage(film, 0, 0, mirror.width, mirror.height);
      }
      pieces.forEach((el, i) => {
        const k = ease((p - 0.03 - i * 0.014) / 0.11);
        el.style.setProperty("--k", k.toFixed(4));
      });
      root.style.setProperty("--head", ease((p - 0.12) / 0.09).toFixed(4));
      const step = p < 0.22 || p > 0.95 ? -1 : Math.min(KIT.length - 1, Math.floor((p - 0.22) / (0.73 / KIT.length)));
      const f = hover.current >= 0 ? hover.current : step;
      if (f !== lastFocus) { lastFocus = f; setFocus(f); }
    });
    return () => { off(); window.removeEventListener("resize", fit); };
  }, []);

  return (
    <section ref={ref} id="kit" className="kit" data-tone="dark" data-place="The ski room" aria-label="The collection">
      <div className="kit__stage">
        <canvas ref={mirrorRef} className="kit__mirror" aria-hidden="true" />
        <div ref={boardRef} className={`kit__board ${focus >= 0 ? "has-focus" : ""}`}>
          <h2 className="kit__head"><span>Built for the feeling</span> <span>of freedom.</span></h2>
          {KIT.map((pc, i) => {
            const [cx, cy, w] = pc.at;
            return (
              <figure
                key={pc.id}
                className={`kit__piece kit__piece--${pc.id} ${focus === i ? "is-focus" : ""}`}
                style={{
                  ["--x" as string]: cx, ["--y" as string]: cy, ["--w" as string]: w,
                  ["--fx" as string]: pc.from[0], ["--fy" as string]: pc.from[1], ["--tilt" as string]: pc.tilt,
                  ["--tx" as string]: pc.tag[0], ["--ty" as string]: pc.tag[1],
                }}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") { hover.current = i; setFocus(i); } }}
                onPointerLeave={() => { hover.current = -1; }}
                tabIndex={0}
                onFocus={() => { hover.current = i; setFocus(i); }}
                onBlur={() => { hover.current = -1; }}
              >
                <img src={pc.img} alt={`${pc.name} — ${pc.colour}`} loading="lazy" draggable={false} />
                {/* the hang tag, on a short string */}
                <figcaption className="kit__tag">
                  <svg className="kit__string" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 8 C 22 26, 40 38, 30 60" /></svg>
                  <span className="kit__no">No. {String(i + 1).padStart(2, "0")}</span>
                  <strong className="kit__name">{pc.name}</strong>
                  <span className="kit__line">{pc.line}</span>
                  <span className="kit__colour">{pc.colour}</span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
