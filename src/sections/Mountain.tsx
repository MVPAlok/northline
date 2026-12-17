import { useRef, useState } from "react";
import { useScrollVar } from "../lib/scroll";
import { STOPS } from "../content";

// her line down the mountain, through every stop
const ROUTE = "M642 150 C 600 210, 548 260, 560 330 C 572 400, 500 430, 520 492 C 540 560, 700 560, 820 580 C 870 588, 890 596, 900 600 C 960 640, 1000 690, 1060 712 C 1120 734, 1170 770, 1210 808";
const RIDGE = "M0 470 L120 380 L190 410 L300 300 L380 330 L470 220 L560 250 L642 118 L720 190 L800 150 L880 230 L980 175 L1080 260 L1190 210 L1300 300 L1420 260 L1520 330 L1600 300";
const FAR = "M0 300 L90 250 L170 280 L260 200 L330 240 L410 170 L500 210 L590 150 M700 160 L790 110 L880 150 L960 120 L1060 170 L1150 130 L1250 190 L1350 150 L1460 200 L1600 160";
const CONTOURS = [
  "M120 520 C 300 470, 420 420, 520 400 C 640 380, 760 400, 900 380 C 1060 360, 1200 410, 1400 420",
  "M60 620 C 260 600, 420 560, 600 560 C 760 560, 860 540, 1000 560 C 1180 584, 1320 600, 1560 580",
  "M80 730 C 300 720, 520 690, 720 690 C 900 690, 1040 700, 1180 740 C 1300 772, 1440 760, 1560 740",
];
const PISTES = [
  { d: "M642 150 C 700 260, 760 330, 800 420 C 840 500, 880 540, 900 600", c: "var(--run-blue)" },
  { d: "M642 150 C 760 220, 860 300, 980 380 C 1080 450, 1080 600, 1060 712", c: "var(--run-red)" },
  { d: "M560 250 C 470 330, 420 420, 400 520 C 380 620, 520 700, 700 760", c: "var(--run-black)" },
];
const trees = Array.from({ length: 26 }, (_, i) => {
  const x = 820 + ((i * 53) % 230) + (i % 3) * 9, y = 560 + ((i * 37) % 90);
  return `M${x} ${y} l7 -20 l7 20 z`;
}).join(" ");
const houses = Array.from({ length: 11 }, (_, i) => {
  const x = 1140 + (i % 6) * 26 + (i > 5 ? 13 : 0), y = 800 + (i > 5 ? 22 : 0);
  return `M${x} ${y} v-10 l9 -8 l9 8 v10 z`;
}).join(" ");

/** The mountain: the piste map, with her line drawn in gold as you scroll, and a still from the film at every stop. */
export function Mountain() {
  const ref = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  const [card, setCard] = useState<number>(-1);
  useScrollVar(ref, "pin", (v) => setP((o) => (Math.abs(o - v) > 0.004 ? v : o)));
  const k = Math.min(1, Math.max(0, (p - 0.08) / 0.75));
  const reached = STOPS.filter((s) => s.at <= k + 0.001).length - 1;
  const shown = card >= 0 ? card : reached;
  return (
    <section ref={ref} id="mountain" className="mt" data-tone="dark" data-place="Piste map" aria-label="The mountain: a piste map of the run">
      <div className="mt__stage">
        <h2 className="mt__title">One mountain.<br /><span>Every way down.</span></h2>
        <svg className="mt__map" viewBox="0 0 1600 900" style={{ ["--draw" as string]: k }}>
          <path className="mt__far" d={FAR} />
          <path className="mt__ridge" d={RIDGE} />
          {CONTOURS.map((d, i) => <path key={i} className="mt__contour" d={d} />)}
          {PISTES.map((r, i) => <path key={i} className="mt__piste" d={r.d} style={{ stroke: r.c }} />)}
          <path className="mt__trees" d={trees} />
          <path className="mt__houses" d={houses} />
          {/* the lift, village to summit */}
          <path className="mt__lift" d="M1190 796 L655 148" />
          {[0.2, 0.4, 0.6, 0.8].map((t) => (
            <path key={t} className="mt__tower" d={`M${1190 - 535 * t} ${796 - 648 * t} v14`} />
          ))}
          <path className="mt__hut" d="M630 150 v-12 l12 -10 l12 10 v12 z" />
          <path className="mt__route mt__route--ghost" d={ROUTE} />
          <path className="mt__route" d={ROUTE} pathLength={1} />
          {STOPS.map((s, i) => (
            <g
              key={s.id}
              className={`mt__stop ${i <= reached ? "is-reached" : ""} ${shown === i ? "is-shown" : ""}`}
              transform={`translate(${s.x} ${s.y})`}
              tabIndex={0}
              role="button"
              aria-label={`${s.name}, ${s.alt}`}
              onPointerEnter={() => setCard(i)}
              onPointerLeave={() => setCard(-1)}
              onFocus={() => setCard(i)}
              onBlur={() => setCard(-1)}
            >
              <circle r="22" className="mt__hit" />
              <circle r="6" className="mt__dot" />
              <text x={i % 2 ? -16 : 16} y="-12" textAnchor={i % 2 ? "end" : "start"} className="mt__name">{s.name}</text>
              <text x={i % 2 ? -16 : 16} y="8" textAnchor={i % 2 ? "end" : "start"} className="mt__alt">{s.alt}</text>
            </g>
          ))}
        </svg>
        {/* the postcard: a still from the film at that point of the run */}
        <figure className="mt__card" aria-hidden="true">
          {STOPS.map((s, i) => (
            <img key={s.id} src={s.card} alt="" loading="lazy" className={shown === i ? "is-on" : ""} />
          ))}
          <figcaption>{shown >= 0 ? `${STOPS[shown].name} · ${STOPS[shown].alt}` : ""}</figcaption>
        </figure>
        <ul className="mt__key" aria-label="Piste colours">
          <li><i style={{ background: "var(--run-blue)" }} />Easy</li>
          <li><i style={{ background: "var(--run-red)" }} />Steeper</li>
          <li><i style={{ background: "var(--run-black)" }} />Steep</li>
          <li><i style={{ background: "var(--gold)" }} />Her line</li>
        </ul>
      </div>
    </section>
  );
}
