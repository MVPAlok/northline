export type FrameSet = "desktop" | "mobile";
export const frameUrl = (i: number, set: FrameSet) => `/frames/${set}/f_${String(i + 1).padStart(4, "0")}.webp`;

/** Reads public/frames/manifest.json (written by `npm run frames`). Returns null if there are no frames yet. */
export async function loadManifest(): Promise<{ count: number; seconds: number } | null> {
  try {
    const r = await fetch("/frames/manifest.json", { cache: "no-store" });
    if (!r.ok) return null;
    const m = await r.json();
    return m.count > 0 ? m : null;
  } catch {
    return null;
  }
}

/**
 * Loads a WebP sequence in passes — every 8th frame first, then 4th, 2nd, the rest —
 * so the whole clip can be scrubbed almost immediately. get(i) returns the nearest loaded frame.
 */
export class FrameStore {
  frames: (ImageBitmap | HTMLImageElement | null)[];
  loaded = 0;
  private aborted = false;

  constructor(private count: number, private set: FrameSet, private onProgress: (loaded: number, total: number) => void) {
    this.frames = new Array(count).fill(null);
  }

  async load() {
    const order: number[] = [];
    const seen = new Set<number>();
    for (const step of [8, 4, 2, 1])
      for (let i = 0; i < this.count; i += step) if (!seen.has(i)) (seen.add(i), order.push(i));
    if (!seen.has(this.count - 1)) order.splice(1, 0, this.count - 1);
    let cursor = 0;
    const worker = async () => {
      while (cursor < order.length && !this.aborted) {
        const i = order[cursor++];
        try {
          const img = new Image();
          img.decoding = "async";
          img.src = frameUrl(i, this.set);
          await img.decode();
          this.frames[i] = "createImageBitmap" in window ? await createImageBitmap(img).catch(() => img) : img;
        } catch {
          /* a missing frame falls back to its neighbour */
        }
        this.onProgress(++this.loaded, this.count);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  }

  get(i: number) {
    const idx = Math.max(0, Math.min(this.count - 1, Math.round(i)));
    if (this.frames[idx]) return this.frames[idx]!;
    for (let d = 1; d < this.count; d++) {
      const a = this.frames[idx - d] ?? this.frames[idx + d];
      if (a) return a;
    }
    return null;
  }

  dispose() {
    this.aborted = true;
    this.frames.forEach((f) => f && "close" in f && f.close());
  }
}
