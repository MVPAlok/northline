import { useEffect, useRef, useState } from "react";
import { useScrollVar } from "../lib/scroll";
import { glideTo } from "../lib/smooth";
import { sound } from "../lib/sound";

/**
 * The valley. The picture is in layers — sky, then the words, then the mountains and the trees in front —
 * so "Find your winter." rises from behind the peaks. The way on is a lift pass: punch it.
 */
export function Valley() {
  const ref = useRef<HTMLElement>(null);
  const passRef = useRef<HTMLButtonElement>(null);
  const [punched, setPunched] = useState(false);
  useScrollVar(ref, "pin");

  // the pass swings on its lanyard, nudged by the cursor
  useEffect(() => {
    const el = passRef.current!;
    let a = 0, v = 0, target = 0, lastX = -1, raf = 0, last = performance.now();
    const move = (e: PointerEvent) => {
      if (lastX >= 0) v += (e.clientX - lastX) * 0.06;
      lastX = e.clientX;
      const r = el.getBoundingClientRect();
      target = Math.max(-6, Math.min(6, (e.clientX - (r.left + r.width / 2)) / 60));
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      v += (-(a - target) * 30 - v * 4) * dt;
      a += v * dt * 10;
      el.style.setProperty("--swing", `${a.toFixed(2)}deg`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); };
  }, []);

  const punch = () => {
    if (punched) return;
    setPunched(true);
    sound.crunch(0.5);
    window.setTimeout(() => {
      const kit = document.getElementById("kit");
      if (kit) glideTo(kit.offsetTop + window.innerHeight * 1.4);
      window.setTimeout(() => setPunched(false), 2400);
    }, 750);
  };

  return (
    <section ref={ref} id="valley" className="vl" data-tone="light" data-tone-low="dark" data-place="The village" aria-label="Find your winter">
      <div className="vl__stage">
        <p className="sr">The valley at golden hour: the village lights coming on below the peaks.</p>
        <h2 className="vl__title">Find your winter.</h2>
        <picture className="vl__layer vl__fg" aria-hidden="true"><img src="/img/valley_fg.webp" alt="" loading="lazy" /></picture>
        <div className="vl__lanyard">
          <button ref={passRef} type="button" className={`pass ${punched ? "is-punched" : ""}`} onClick={punch} aria-label="Explore the collection">
            <span className="pass__top"><b>Northline</b><span>Season pass</span></span>
            <span className="pass__main">Explore the collection</span>
            <span className="pass__meta"><span>Holder</span><b>You</b></span>
            <span className="pass__meta"><span>Valid</span><b>Any day it snows</b></span>
            <span className="pass__punch" aria-hidden="true"><i /></span>
            <span className="pass__chips" aria-hidden="true"><i /><i /><i /><i /><i /></span>
          </button>
        </div>
      </div>
    </section>
  );
}
