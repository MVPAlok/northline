import { useRef } from "react";
import { useScrollVar } from "../lib/scroll";
import { PRINCIPLES } from "../content";

function Principle({ p, i }: { p: (typeof PRINCIPLES)[number]; i: number }) {
  const ref = useRef<HTMLElement>(null);
  useScrollVar(ref, "pass");
  return (
    <article ref={ref} className={`pr pr--${p.shape}`} style={{ ["--n" as string]: i }}>
      <div className="pr__frame">
        <img src={p.img} alt="" loading="lazy" />
      </div>
      <h3 className="pr__word"><span>{p.word[0]}</span> <span>{p.word[1]}</span></h3>
      <p className="pr__text">{p.text}</p>
    </article>
  );
}

/** Our story. One long line moves across, then three principles — each a still from the film, cut to its own shape. */
export function Story() {
  const lineRef = useRef<HTMLDivElement>(null);
  useScrollVar(lineRef, "pass");
  return (
    <section id="story" className="st" data-tone="dark" data-place="Mid-station" aria-label="Our story">
      <div ref={lineRef} className="st__run">
        <h2 className="st__line">Made for the moments between destinations.</h2>
      </div>
      {PRINCIPLES.map((p, i) => <Principle key={i} p={p} i={i} />)}
    </section>
  );
}
