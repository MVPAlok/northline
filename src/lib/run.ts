/** Where you are on the mountain, shared between the hero, the bar and the altitude readout. */
export const run = {
  /** film time, seconds */
  t: 0,
  /** 0–1 through the hero */
  hero: 0,
  /** is the picture under the bar bright? */
  bright: false,
  /** …and under the altitude readout, bottom left? */
  brightLow: false,
};

/** The page is one descent: 2,940 m at the summit to 1,810 m at the valley station. */
export const SUMMIT = 2940;
export const VALLEY = 1810;
/** How far down the mountain the film takes you; the rest of the page carries on to the valley. */
export const FILM_DROP = 0.65;
