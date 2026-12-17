import { useEffect, useRef } from "react";
import { onFrame } from "../lib/scroll";
import { FILM_DROP, SUMMIT, VALLEY, run } from "../lib/run";
import { placeAt } from "../hero/timeline";

// the run's profile, summit (left) to valley station (right): the north face, the kicker, the wood, the meadow, the village
const PATH = "M2 6 C 18 8, 26 16, 40 20 S 60 25, 66 27 L 70 24 L 74 30 C 90 34, 104 36, 120 38 S 142 40, 156 40 C 172 42, 186 46, 218 50";

/** Where you are on the mountain: a dot on the run's profile, with the altitude beside it. */
export function Profile() {
  const ref = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const doneRef = useRef<SVGPathElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const placeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const path = pathRef.current!, len = path.getTotalLength();
    doneRef.current!.style.strokeDasharray = `${len}`;
    let lastM = -1, lastPlace = "", lastTone = "", lastK = -1;
    return onFrame(() => {
      const hero = document.getElementById("run");
      const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - window.innerHeight : 1;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      const k = Math.min(1, y <= heroEnd ? (y / Math.max(1, heroEnd)) * FILM_DROP : FILM_DROP + ((y - heroEnd) / Math.max(1, max - heroEnd)) * (1 - FILM_DROP));
      if (Math.abs(k - lastK) > 0.0005) {
        lastK = k;
        const pt = path.getPointAtLength(len * k);
        dotRef.current!.setAttribute("cx", pt.x.toFixed(2));
        dotRef.current!.setAttribute("cy", pt.y.toFixed(2));
        doneRef.current!.style.strokeDashoffset = `${len * (1 - k)}`;
      }
      const m = Math.round((SUMMIT - k * (SUMMIT - VALLEY)) / 5) * 5;
      if (m !== lastM) { lastM = m; numRef.current!.textContent = m.toLocaleString("en-US"); }
      let place = placeAt(run.t);
      let tone = run.brightLow ? "dark" : "light";
      if (y > heroEnd) {
        const sec = document.elementsFromPoint(window.innerWidth / 2, window.innerHeight * 0.5).map((n) => n.closest<HTMLElement>("[data-place]")).find(Boolean);
        place = k > 0.985 ? "Valley station" : sec?.dataset.place ?? "The meadow";
        const low = document.elementsFromPoint(40, window.innerHeight - 30).map((n) => n.closest<HTMLElement>("[data-tone]")).find(Boolean);
        tone = low ? (low.dataset.toneLow ?? low.dataset.tone ?? "dark") : "dark";
      }
      if (place !== lastPlace) { lastPlace = place; placeRef.current!.textContent = place; }
      if (tone !== lastTone) { lastTone = tone; ref.current!.dataset.tone = tone; }
    });
  }, []);

  return (
    <div ref={ref} className="prof" data-tone="light" aria-hidden="true">
      <p className="prof__read"><span ref={numRef}>2,940</span><small> m</small><span ref={placeRef} className="prof__place">Summit</span></p>
      <svg className="prof__svg" viewBox="0 0 220 54">
        <path ref={pathRef} className="prof__run" d={PATH} />
        <path ref={doneRef} className="prof__done" d={PATH} />
        <circle ref={dotRef} className="prof__dot" r="3.2" cx="2" cy="6" />
      </svg>
    </div>
  );
}
