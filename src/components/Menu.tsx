import { useEffect } from "react";
import { glideTo } from "../lib/smooth";

const RUNS = [
  { name: "The run", alt: "2,940 m", to: "top" },
  { name: "The kit", alt: "2,150 m", to: "kit" },
  { name: "Our story", alt: "2,040 m", to: "story" },
  { name: "The mountain", alt: "1,960 m", to: "mountain" },
  { name: "The valley", alt: "1,860 m", to: "valley" },
];

/** The menu: the page as a list of runs, each with its altitude. */
export function Menu({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, onClose]);
  const go = (id: string) => {
    onClose();
    const el = id === "top" ? null : document.getElementById(id);
    window.setTimeout(() => glideTo(el ? el.offsetTop + (id === "kit" ? window.innerHeight * 1.3 : 0) : 0), 350);
  };
  return (
    <div className={`menu ${open ? "is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!open}>
      <button type="button" className="menu__close" onClick={onClose} tabIndex={open ? 0 : -1}>Close</button>
      <ol className="menu__runs">
        {RUNS.map((r, i) => (
          <li key={r.to} style={{ ["--i" as string]: i }}>
            <button type="button" onClick={() => go(r.to)} tabIndex={open ? 0 : -1}>
              <span className="menu__name">{r.name}</span>
              <span className="menu__alt">{r.alt}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="menu__foot">Northline · A different kind of winter.</p>
    </div>
  );
}
