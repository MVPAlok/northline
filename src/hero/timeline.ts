/**
 * The run, as the scroll sees it. Every value is in seconds of the film or 0–1 of the hero's scroll.
 * Tune pacing here: a flat stretch (same film time across a scroll range) is a pause.
 */
export const FILM_SECONDS = 40.04;

/** [scroll progress, film time] — linear between keys. */
export const KEYS: [number, number][] = [
  [0, 0],
  [0.045, 0.3],   // the strap — barely moving under the wordmark
  [0.15, 4.6],
  [0.235, 5.6],   // the face — slow right down on the silly face
  [0.43, 16.0],   // the drop and the descent
  [0.52, 22.6],
  [0.6, 24.2],    // the top of the jump, in front of the sun
  [0.76, 34.0],   // landing, the larch wood, the meadow
  [0.86, 39.6],   // the fall, the camera rising overhead
  [1, 39.95],     // hold: the line is pressed into the snow
];

/** The hard cut in the film, hidden behind a burst of powder. */
export const CUT_AT = 13.17;
/** Powder thrown up on landing. */
export const LANDING_AT = 27.0;

/** Where the copy lives: fade in a→b, hold, fade out c→d (scroll progress). */
export const LINES = {
  mark: [-1, 0, 0.055, 0.1],
  face: [0.155, 0.18, 0.235, 0.26],
  drop: [0.27, 0.3, 0.37, 0.41],
  air: [0.525, 0.55, 0.6, 0.625],
  woods: [0.65, 0.675, 0.735, 0.76],
} as const;
/** The closing line is carved into the snow across this range. */
export const CARVE: [number, number] = [0.87, 0.97];

/** Named stretches of the mountain, by film time — shown beside the altitude. */
export const PLACES: [number, string][] = [
  [0, "Summit"],
  [7, "North face"],
  [16, "The kicker"],
  [27, "Larch wood"],
  [35, "The meadow"],
];

/** Snowfall by film time: how much falls, and which way the air moves. */
export type Weather = { density: number; wind: number; fall: number; drift: number };
export const WEATHER: [number, Weather][] = [
  [0, { density: 0.35, wind: 0.15, fall: 0.6, drift: 0.4 }],
  [7, { density: 0.5, wind: 0.2, fall: 0.7, drift: 0.5 }],
  [10, { density: 0.75, wind: -1.4, fall: 1.4, drift: 0.3 }],   // speed: snow streams past
  [16, { density: 0.8, wind: -1.6, fall: 1.5, drift: 0.3 }],
  [21, { density: 0.55, wind: -0.3, fall: 0.35, drift: 0.7 }],  // the jump: everything floats
  [26, { density: 0.55, wind: -0.3, fall: 0.4, drift: 0.7 }],
  [28, { density: 0.6, wind: -0.5, fall: 0.8, drift: 0.6 }],    // the wood: soft, deep
  [35, { density: 0.45, wind: 0.1, fall: 0.5, drift: 0.5 }],
  [38, { density: 0.2, wind: 0, fall: 0.25, drift: 0.3 }],      // lying still
];

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Film time for a scroll progress: a monotone cubic through KEYS, so the film eases into each pause
 * and out of it again (no hard starts and stops), and never runs backwards between keys.
 */
const slopes = (() => {
  const n = KEYS.length, d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((KEYS[i + 1][1] - KEYS[i][1]) / (KEYS[i + 1][0] - KEYS[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return m;
})();
export function timeAt(p: number) {
  if (p <= KEYS[0][0]) return KEYS[0][1];
  for (let i = 1; i < KEYS.length; i++) {
    const [p1, t1] = KEYS[i];
    if (p <= p1) {
      const [p0, t0] = KEYS[i - 1];
      const h = p1 - p0, s = (p - p0) / h, s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * t0 + (s3 - 2 * s2 + s) * h * slopes[i - 1] + (-2 * s3 + 3 * s2) * t1 + (s3 - s2) * h * slopes[i];
    }
  }
  return KEYS[KEYS.length - 1][1];
}

/** Opacity of a line at a scroll progress. */
export function lineAlpha([a, b, c, d]: readonly number[], p: number) {
  if (p < b) return clamp01((p - a) / Math.max(1e-6, b - a));
  if (p > c) return 1 - clamp01((p - c) / Math.max(1e-6, d - c));
  return 1;
}

export function weatherAt(t: number): Weather {
  let i = 1;
  while (i < WEATHER.length - 1 && WEATHER[i][0] < t) i++;
  const [t0, w0] = WEATHER[i - 1], [t1, w1] = WEATHER[i];
  const k = clamp01((t - t0) / Math.max(1e-6, t1 - t0));
  return {
    density: lerp(w0.density, w1.density, k),
    wind: lerp(w0.wind, w1.wind, k),
    fall: lerp(w0.fall, w1.fall, k),
    drift: lerp(w0.drift, w1.drift, k),
  };
}

export function placeAt(t: number) {
  let name = PLACES[0][1];
  for (const [at, n] of PLACES) if (t >= at) name = n;
  return name;
}

/** The picture's grade by film time: exposure, contrast, saturation, warmth (−1 cool … 1 warm). */
export type Grade = [number, number, number, number];
export const GRADES: [number, Grade][] = [
  [0, [1.0, 1.04, 0.98, -0.35]],    // the summit: cool, clean
  [7, [1.02, 1.06, 1.02, -0.2]],
  [12, [1.04, 1.12, 1.08, -0.1]],   // the descent: crisper
  [21, [1.07, 1.04, 1.05, 0.25]],   // the jump: sun
  [26, [1.03, 1.06, 1.06, 0.35]],
  [30, [1.02, 1.08, 1.1, 0.6]],     // the larch wood: gold
  [35, [1.05, 1.0, 0.95, 0.1]],
  [39, [1.06, 0.98, 0.9, -0.1]],    // lying in the snow: soft white
];
export function gradeAt(t: number): Grade {
  let i = 1;
  while (i < GRADES.length - 1 && GRADES[i][0] < t) i++;
  const [t0, g0] = GRADES[i - 1], [t1, g1] = GRADES[i];
  const k = clamp01((t - t0) / Math.max(1e-6, t1 - t0));
  return g0.map((v, j) => lerp(v, g1[j], k)) as Grade;
}

/** Where the sun sits in the frame at the top of the jump (0–1 of the picture), and when it blooms. */
export const SUN = { x: 0.585, y: 0.49, from: 22.3, peak: 23.5, to: 24.9 };
/** The speed blur: only on the descent and the run-in to the jump. */
export const BLUR_SPAN: [number, number] = [8, 21];
/** The top of the jump: the sound drops out here. */
export const APEX: [number, number] = [22.6, 24.6];
