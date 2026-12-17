import { useEffect, useRef } from "react";
import { onFrame } from "../lib/scroll";
import { Snow } from "../hero/Snow";

const AIR = { density: 0.32, wind: 0.08, fall: 0.45, drift: 0.55 };

/** A light snowfall over the rest of the page, after the film. */
export function PageSnow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current!;
    const snow = new Snow(c, window.innerWidth < 768);
    const resize = () => snow.resize();
    window.addEventListener("resize", resize);
    const off = onFrame((dt, vel) => {
      const hero = document.getElementById("run");
      const past = hero ? window.scrollY > hero.offsetTop + hero.offsetHeight - window.innerHeight * 0.4 : true;
      c.style.opacity = past ? "1" : "0";
      if (past && !document.hidden) snow.step(dt, AIR, vel, performance.now());
    });
    return () => { off(); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={ref} className="pagesnow" aria-hidden="true" />;
}
