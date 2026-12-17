/** The words and pictures of the page below the film. Change copy here. */

export type Piece = {
  id: string; name: string; line: string; colour: string; img: string;
  /** where it lies on the snow, in a 1600 × 900 picture: centre x, centre y, width */
  at: [number, number, number];
  /** where its tag hangs, relative to the piece (fraction of its width/height) */
  tag: [number, number];
  /** which way it arrives from */
  from: [number, number];
  tilt: number;
};

export const KIT: Piece[] = [
  { id: "jacket", name: "Ridge Down", line: "Warm enough to stop and look.", colour: "Black · ice-blue lining", img: "/img/kit_jacket.webp", at: [590, 560, 470], tag: [0.9, 0.05], from: [-1, 0.4], tilt: -3 },
  { id: "goggles", name: "Halo", line: "Made for the silly face.", colour: "Black · dusk mirror lens", img: "/img/kit_goggles.webp", at: [850, 245, 300], tag: [0.95, 0.15], from: [0.2, -1], tilt: 4 },
  { id: "helmet", name: "Dome", line: "For the days you go a little faster.", colour: "Matte black", img: "/img/kit_helmet.webp", at: [1110, 300, 250], tag: [0.9, 0.85], from: [0.6, -1], tilt: -5 },
  { id: "pack", name: "Couloir 18", line: "Room for a flask and a spare pair of gloves.", colour: "Slate blue", img: "/img/kit_backpack.webp", at: [1050, 640, 240], tag: [-0.1, 0.15], from: [1, 0.6], tilt: 6 },
  { id: "gloves", name: "Ember", line: "Thick enough for snowballs.", colour: "Black · ice-blue cuff", img: "/img/kit_gloves.webp", at: [215, 650, 290], tag: [0.95, 0.1], from: [-1, 1], tilt: 5 },
  { id: "skis", name: "Line", line: "Light enough to leave the plan behind.", colour: "Black · ember tips · gold line", img: "/img/kit_skis.webp", at: [1420, 470, 340], tag: [-0.35, 0.3], from: [1, -0.2], tilt: -2 },
];

export const PRINCIPLES = [
  { word: ["Explore", "freely."], text: "Some mornings the whole plan is: up.", img: "/img/story_summit.webp", shape: "tall" },
  { word: ["Move", "naturally."], text: "Let the mountain set the pace. It usually knows.", img: "/img/story_jump.webp", shape: "wide" },
  { word: ["Find your", "own winter."], text: "Yours might be fast. Yours might be lying in the snow, laughing.", img: "/img/story_wood.webp", shape: "square" },
] as const;

/** The runs on the piste map, in the order she skied them. x/y in a 1600 × 900 map. */
export const STOPS = [
  { id: "summit", name: "Summit", alt: "2,940 m", x: 642, y: 150, card: "/img/card_summit.webp", at: 0 },
  { id: "northface", name: "North face", alt: "2,720 m", x: 560, y: 330, card: "/img/card_northface.webp", at: 0.18 },
  { id: "kicker", name: "The kicker", alt: "2,520 m", x: 520, y: 492, card: "/img/card_kicker.webp", at: 0.36 },
  { id: "wood", name: "Larch wood", alt: "2,425 m", x: 900, y: 600, card: "/img/card_wood.webp", at: 0.6 },
  { id: "meadow", name: "The meadow", alt: "2,205 m", x: 1060, y: 712, card: "/img/card_meadow.webp", at: 0.8 },
  { id: "valley", name: "Valley station", alt: "1,810 m", x: 1210, y: 808, card: "/img/card_valley.webp", at: 1 },
];

export const LIFTS = [
  { line: "Collection", to: "kit", status: "Open" },
  { line: "Our story", to: "story", status: "Open" },
  { line: "The mountain", to: "mountain", status: "Open" },
  { line: "The valley", to: "valley", status: "Open" },
  { line: "Journal", to: "", status: "First snow" },
];
