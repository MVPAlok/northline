import { useEffect, useRef, useState } from "react";
import { onFrame } from "../lib/scroll";
import { run } from "../lib/run";
import { sound } from "../lib/sound";
import { glideTo } from "../lib/smooth";

/** The bar: wordmark left, links right. It reads the picture under it and turns dark over bright snow. */
export function Bar({ onMenu }: { onMenu: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => sound.subscribe(setOn), []);
  useEffect(() => {
    let last: boolean | null = null;
    return onFrame(() => {
      const hero = document.getElementById("run");
      const kit = document.querySelector<HTMLElement>(".kit.is-on");
      const inHero = !kit && hero ? window.scrollY < hero.offsetTop + hero.offsetHeight - window.innerHeight * 0.5 : false;
      // below the film, the section under the bar says whether it is light or dark
      let dark = true;
      if (inHero) dark = run.bright;
      else {
        const el = document.elementsFromPoint(window.innerWidth / 2, 36).map((n) => n.closest<HTMLElement>("[data-tone]")).find(Boolean);
        dark = el ? el.dataset.tone === "dark" : true;
      }
      if (dark !== last) { last = dark; ref.current!.dataset.tone = dark ? "dark" : "light"; }
    });
  }, []);
  const go = (id: string) => (e: React.MouseEvent) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    glideTo(el.offsetTop + (id === "kit" ? window.innerHeight * 1.3 : 0));
  };
  return (
    <header ref={ref} className="bar" data-tone="light">
      <a className="bar__mark" href="#top" onClick={(e) => { e.preventDefault(); glideTo(0); }} aria-label="Northline — back to the summit">Northline</a>
      <nav className="bar__nav" aria-label="Main">
        <a href="#kit" onClick={go("kit")}>Collection</a>
        <a href="#story" onClick={go("story")}>Our story</a>
        <button type="button" className="bar__sound" onClick={() => void sound.toggle()} aria-pressed={on}>
          <span className="bar__wave" aria-hidden="true"><i /><i /><i /></span>{on ? "Sound on" : "Sound off"}
        </button>
        <button type="button" onClick={onMenu} aria-haspopup="dialog">Menu</button>
      </nav>
    </header>
  );
}
