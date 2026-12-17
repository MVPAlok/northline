/**
 * The headlines that live in the sky. They are painted onto a canvas here, then keyed behind the peaks,
 * the clouds and her by the film shader. Each one has its own way in and out.
 */
const FONT = '"Archivo Variable", "Archivo", "Helvetica Neue", Arial, sans-serif';
const MIDNIGHT = "#172630";
const STRETCH: [number, CanvasFontStretch][] = [
  [62.5, "extra-condensed"], [75, "condensed"], [87.5, "semi-condensed"], [100, "normal"], [112.5, "semi-expanded"], [125, "expanded"],
];

/** Sets a width on the canvas font: the nearest named width, with the remainder made up by a small horizontal scale. */
function widthAt(ctx: CanvasRenderingContext2D, pct: number) {
  let best = STRETCH[0];
  for (const s of STRETCH) if (s[0] <= pct) best = s;
  ctx.fontStretch = best[1];
  return pct / best[0];
}

export type HeadlineState = { air: number; airOut: number };

export class Headlines {
  readonly canvas = document.createElement("canvas");
  readonly emboss = document.createElement("canvas");
  private ctx = this.canvas.getContext("2d")!;
  private w = 1;
  private h = 1;
  private phone = false;
  private blank = false;

  resize(w: number, h: number) {
    // the headline layer is drawn a little under full resolution; the shader samples it smoothly
    const s = Math.min(1.25, window.devicePixelRatio || 1);
    this.w = Math.round(w * s);
    this.h = Math.round(h * s);
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.phone = w < 768;
    this.paintEmboss();
    this.blank = false;
  }

  /** "A different kind of winter." — blurred, so the shader can read it as a height field. */
  private paintEmboss() {
    const c = this.emboss, w = this.w, h = this.h;
    c.width = w; c.height = h;
    const x = c.getContext("2d")!;
    x.clearRect(0, 0, w, h);
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.textBaseline = "alphabetic";
    x.filter = `blur(${Math.max(1.5, w / 900).toFixed(1)}px)`;
    if (this.phone) {
      const size = w * 0.13;
      x.font = `800 ${size}px ${FONT}`;
      const k = widthAt(x, 100);
      x.save(); x.translate(w / 2, h * 0.15); x.scale(k, 1); x.fillText("A different", 0, 0); x.restore();
      x.save(); x.translate(w / 2, h * 0.15 + size * 1.02); x.scale(k, 1); x.fillText("kind of winter.", 0, 0); x.restore();
    } else {
      const size = w * 0.07;
      x.font = `800 ${size}px ${FONT}`;
      const k = widthAt(x, 112.5);
      x.save(); x.translate(w / 2, h * 0.205); x.scale(k, 1); x.fillText("A different kind of winter.", 0, 0); x.restore();
    }
  }

  /** Paints the visible headlines. Returns false when there is nothing to show (so the texture need not change). */
  paint(s: HeadlineState): boolean {
    const any = s.air > 0.001;
    if (!any && this.blank) return false;
    const { ctx, w, h, phone } = this;
    ctx.clearRect(0, 0, w, h);
    this.blank = !any;
    if (!any) return true;
    const side = phone ? w * 0.06 : Math.max(18, w * 0.036);

    // For a second, nothing is heavy. — floats in slowly, hangs behind her
    if (s.air > 0.001) {
      const size = phone ? w * 0.105 : w * 0.067;
      ctx.font = `500 ${size}px ${FONT}`;
      const k = widthAt(ctx, 100);
      ctx.save();
      ctx.globalAlpha = s.air * (1 - s.airOut);
      ctx.fillStyle = MIDNIGHT;
      ctx.textAlign = phone ? "center" : "left";
      const x0 = phone ? w / 2 : side, y0 = phone ? h * 0.14 : h * 0.25;
      const fl = (1 - easeOut(s.air)) * h * 0.06;
      ["For a second,", "nothing is heavy."].forEach((t, i) => {
        ctx.save();
        ctx.translate(x0 - s.airOut * w * (0.18 + i * 0.08), y0 + i * size * 1.02 + fl * (1 + i * 0.6));
        ctx.scale(k, 1);
        ctx.fillText(t, 0, 0);
        ctx.restore();
      });
      ctx.restore();
    }

    return true;
  }
}

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
