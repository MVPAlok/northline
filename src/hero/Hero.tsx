import { useEffect, useRef } from "react";
import { FrameStore, loadManifest, type FrameSet } from "./FrameStore";
import { onFrame, useScrollVar } from "../lib/scroll";
import { run } from "../lib/run";
import { sound } from "../lib/sound";
import { Snow } from "./Snow";
import { FilmGL } from "./FilmGL";
import { Headlines } from "./Headlines";
import {
  APEX, BLUR_SPAN, CARVE, CUT_AT, FILM_SECONDS, LANDING_AT, LINES, SUN,
  clamp01, gradeAt, lineAlpha, timeAt, weatherAt,
} from "./timeline";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Letters as spans, each with its own order and tilt, for entrances that don't land all at once. */
function Letters({ text, seed = 1 }: { text: string; seed?: number }) {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return (
    <>
      {text.split(" ").map((word, wi) => (
        <span key={wi}>
          {wi > 0 && " "}
          <span className="lt__word">
            {[...word].map((ch, i) => (
              <span key={i} className="lt" style={{ ["--k" as string]: rnd().toFixed(3), ["--r" as string]: ((rnd() - 0.5) * 24).toFixed(1), ["--i" as string]: i }}>{ch}</span>
            ))}
          </span>
        </span>
      ))}
    </>
  );
}

/**
 * The run: 40 seconds of film scrubbed by a gliding scroll, drawn on the GPU — graded, blurred with speed,
 * with the headlines keyed into the sky behind the peaks — and snow in front of it all.
 */
export function Hero({ onProgress }: { onProgress: (p: number) => void }) {
  const ref = useRef<HTMLElement>(null);
  const filmRef = useRef<HTMLCanvasElement>(null);
  const snowRef = useRef<HTMLCanvasElement>(null);
  const p = useRef(0);
  const progressCb = useRef(onProgress);
  progressCb.current = onProgress;

  useScrollVar(ref, "pin", (v) => (p.current = v));

  useEffect(() => {
    const root = ref.current!;
    const canvas = filmRef.current!;
    const calm = reduced();
    const phone = window.innerWidth < 768;
    const gl = FilmGL.create(canvas);
    const ctx2d = gl ? null : canvas.getContext("2d")!;
    const heads = new Headlines();
    const snow = calm ? null : new Snow(snowRef.current!, phone);
    const probe = document.createElement("canvas");
    probe.width = 32; probe.height = 18;
    const pctx = probe.getContext("2d", { willReadFrequently: true })!;
    const lines = Object.entries(LINES).flatMap(([k, r]) => [...root.querySelectorAll<HTMLElement>(`[data-line="${k}"]`)].map((el) => [k, el, r] as const));
    root.classList.toggle("is-gl", !!gl);
    const drop = root.querySelector<HTMLElement>(".hx__drop")!;

    let store: FrameStore | null = null;
    let count = 0, shown = 0, lastT = 0, stretch = 0, tick = 0, alive = true, fontsReady = false;
    let w = 1, h = 1;

    const resize = () => {
      const dpr = Math.min(phone ? 2 : 1.75, window.devicePixelRatio || 1);
      w = Math.round(canvas.clientWidth * dpr);
      h = Math.round(canvas.clientHeight * dpr);
      canvas.width = w; canvas.height = h;
      heads.resize(canvas.clientWidth, canvas.clientHeight);
      if (gl && fontsReady) gl.setEmboss(heads.emboss);
      snow?.resize();
      gl?.reset();
    };
    resize();
    window.addEventListener("resize", resize);
    document.fonts.ready.then(() => { fontsReady = true; heads.resize(canvas.clientWidth, canvas.clientHeight); gl?.setEmboss(heads.emboss); });

    (async () => {
      const m = await loadManifest();
      if (!alive || !m) return;
      count = m.count;
      const set: FrameSet = phone ? "mobile" : "desktop";
      store = new FrameStore(count, set, (n, total) => {
        progressCb.current(n / total);
        if (n >= total) { root.classList.add("is-loaded"); window.setTimeout(() => root.classList.add("is-open"), 1400); }
      });
      void store.load();
    })();

    const off = onFrame((dt, vel) => {
      const hp = p.current;
      const target = timeAt(hp);
      shown += (target - shown) * (1 - Math.exp(-dt * 14));
      if (Math.abs(target - shown) < 0.001) shown = target;
      run.t = shown;
      run.hero = hp;
      const speed = calm ? 0 : clamp01(Math.abs(vel) / 2600);
      stretch += (speed - stretch) * Math.min(1, dt * 4);

      // headline layer state
      const st = { air: 0, airOut: 0 };
      for (const [k, el, r] of lines) {
        const a = lineAlpha(r, hp);
        const out = hp > r[2] ? clamp01((hp - r[2]) / (r[3] - r[2])) : 0;
        const inn = hp < r[1] ? clamp01((hp - r[0]) / (r[1] - r[0])) : out > 0 ? 1 : 1;
        if (k === "air") { st.air = out > 0 ? 1 : inn; st.airOut = out; }
        else if (k === "woods") el.style.setProperty("--light", clamp01((hp - r[0]) / (r[3] - r[0])).toFixed(3));
        el.style.visibility = a > 0.001 ? "visible" : "hidden";
        el.style.setProperty("--in", inn.toFixed(3));
        el.style.setProperty("--out", out.toFixed(3));
      }
      if (!gl) st.air = 0;
      drop.style.fontStretch = `${(78 + stretch * 47).toFixed(1)}%`;
      drop.style.letterSpacing = `${(stretch * 0.05).toFixed(3)}em`;

      if (store && count) {
        const fi = Math.min(count - 1, Math.max(0, (shown / FILM_SECONDS) * (count - 1)));
        const a = Math.floor(fi), b = Math.min(count - 1, a + 1);
        const A = store.get(a), B = store.get(b) ?? A;
        if (A && B) {
          if (gl) {
            gl.setFrames(a, A, b, B);
            if (fontsReady && heads.paint(st)) gl.setText(heads.canvas);
            const sunK = shown < SUN.peak ? clamp01((shown - SUN.from) / (SUN.peak - SUN.from)) : 1 - clamp01((shown - SUN.peak) / (SUN.to - SUN.from));
            const blurOn = shown > BLUR_SPAN[0] && shown < BLUR_SPAN[1] ? Math.sin(((shown - BLUR_SPAN[0]) / (BLUR_SPAN[1] - BLUR_SPAN[0])) * Math.PI) : 0;
            gl.draw(w, h, {
              mix: calm ? Math.round(fi - a) : fi - a,
              blur: calm || phone ? 0 : (0.012 + stretch * 0.075) * blurOn,
              bloom: calm ? 0 : sunK * sunK * (3 - 2 * sunK) * 0.9,
              time: performance.now() / 1000,
              carve: clamp01((hp - CARVE[0]) / (CARVE[1] - CARVE[0])),
              cap: 1,
              emboss: hp > CARVE[0] - 0.01,
              grade: gradeAt(shown),
              sun: [SUN.x, SUN.y],
            }, 0.035);
          } else if (ctx2d) {
            const s = Math.max(w / A.width, h / A.height);
            ctx2d.drawImage(A, (w - A.width * s) / 2, (h - A.height * s) / 2, A.width * s, A.height * s);
          }
          // the light under the bar and under the profile, from a 32×18 thumbnail every few frames
          if (++tick % 8 === 0) {
            pctx.drawImage(canvas, 0, 0, 32, 18);
            const lum = (x: number, y: number, ww: number, hh: number) => {
              const d = pctx.getImageData(x, y, ww, hh).data;
              let s = 0;
              for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
              return s / (d.length / 4);
            };
            run.bright = lum(0, 0, 32, 3) > 168;
            run.brightLow = lum(0, 14, 8, 4) > 168;
          }
        }
      }

      // powder at the cut and the landing; a few flakes hit the lens
      const near = 1 - clamp01(Math.abs(shown - CUT_AT) / 0.5);
      root.style.setProperty("--powder", calm ? "0" : (near * near).toFixed(3));
      const crossed = (at: number) => (lastT < at) !== (shown < at) && Math.abs(shown - lastT) < 2;
      if (crossed(CUT_AT)) { snow?.puff(0.5, 0.95, 70); snow?.splat(6); sound.crunch(0.8); }
      if (crossed(LANDING_AT)) { snow?.puff(0.5, 0.9, 54); snow?.splat(4); sound.crunch(1); }
      const visible = root.getBoundingClientRect().bottom > 0;
      if (snow && visible && !document.hidden) snow.step(dt, weatherAt(shown), vel, performance.now());
      sound.update(dt, speed, shown > 7 && shown < 36, shown > APEX[0] && shown < APEX[1], visible);
      lastT = shown;
    });

    return () => { alive = false; off(); store?.dispose(); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <section ref={ref} id="run" className="hx" aria-label="The run: a forty-second film down the mountain, played by scrolling">
      <div className="hx__stage">
        <canvas ref={filmRef} className="hx__film" aria-hidden="true" />
        <div className="hx__powder" aria-hidden="true" />

        <div className="hx__line hx__mark" data-line="mark">
          <h1 className="hx__wordmark" aria-label="Northline"><span aria-hidden="true"><Letters text="NORTHLINE" seed={3} /></span></h1>
          <p className="hx__tag">A different kind of winter.</p>
        </div>
        <p className="hx__line hx__hint" data-line="mark">Scroll to drop in</p>
        <p className="hx__line hx__face" data-line="face" aria-label="Goggles down. Dignity optional.">
          <span aria-hidden="true"><Letters text="Goggles down." seed={7} /><br /><Letters text="Dignity optional." seed={11} /></span>
        </p>
  
        <p className="hx__line hx__dropWrap" data-line="drop"><span className="hx__drop">Drop in.</span></p>
        <p className="hx__line hx__woods" data-line="woods">The best runs<br />don&rsquo;t have names.</p>
        <p className="sr" data-line="air">For a second, nothing is heavy.</p>
        {/* the sky line and the line in the snow are drawn into the film itself; these copies are for screen readers */}
        <p className="sr">A different kind of winter.</p>

        <canvas ref={snowRef} className="hx__snow" aria-hidden="true" />
      </div>
    </section>
  );
}
