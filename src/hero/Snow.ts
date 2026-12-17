import type { Weather } from "./timeline";

/**
 * Snow in three depths, drawn as soft painted discs to sit inside a drawn film:
 *  far — fine dust; middle — sharp flakes; near — big out-of-focus flakes close to the lens.
 * At speed the flakes stretch into streaks. The cursor is wind. Now and then a flake lands
 * on the lens and melts into a droplet.
 */
type Flake = { x: number; y: number; r: number; a: number; layer: 0 | 1 | 2; ph: number; vx: number; vy: number; life: number };
type Lens = { x: number; y: number; r: number; age: number; hold: number; melt: number };

const LAYERS = [
  { count: 46, r: [0.6, 1.3], a: [0.22, 0.45], speed: 0.35, sway: 6 },
  { count: 30, r: [1.3, 2.4], a: [0.55, 0.85], speed: 0.85, sway: 14 },
  { count: 9, r: [5, 10], a: [0.25, 0.45], speed: 1.8, sway: 28 },
];

function sprite(size: number, soft: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const s = c.getContext("2d")!, m = size / 2;
  const g = s.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(soft, "rgba(250,252,255,0.8)");
  g.addColorStop(1, "rgba(236,244,252,0)");
  s.fillStyle = g;
  s.fillRect(0, 0, size, size);
  return c;
}
/** A melted flake on the lens: clear in the middle, a bright rim below, a glint above. */
function droplet(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const s = c.getContext("2d")!, m = size / 2;
  const g = s.createRadialGradient(m, m * 1.08, m * 0.55, m, m, m);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.82, "rgba(255,255,255,0.32)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  s.fillStyle = g;
  s.beginPath(); s.arc(m, m, m, 0, Math.PI * 2); s.fill();
  s.fillStyle = "rgba(255,255,255,0.85)";
  s.beginPath(); s.ellipse(m * 0.72, m * 0.62, m * 0.13, m * 0.08, -0.6, 0, Math.PI * 2); s.fill();
  return c;
}

export class Snow {
  private ctx: CanvasRenderingContext2D;
  private flakes: Flake[] = [];
  private burst: Flake[] = [];
  private lens: Lens[] = [];
  private sharp = sprite(64, 0.45);
  private soft = sprite(64, 0.12);
  private drop = droplet(96);
  private w = 0;
  private h = 0;
  private mx = -999;
  private my = -999;
  private mvx = 0;
  private mvy = 0;

  constructor(private canvas: HTMLCanvasElement, private light = false) {
    this.ctx = canvas.getContext("2d")!;
    this.resize();
    const k = light ? 0.5 : 1;
    for (const [li, L] of LAYERS.entries())
      for (let i = 0; i < Math.round(L.count * k); i++) this.flakes.push(this.make(li as 0 | 1 | 2, true));
    if (!light) {
      window.addEventListener("pointermove", (e) => {
        if (this.mx > -900) { this.mvx = e.clientX - this.mx; this.mvy = e.clientY - this.my; }
        this.mx = e.clientX; this.my = e.clientY;
      }, { passive: true });
    }
  }

  resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private make(layer: 0 | 1 | 2, anywhere: boolean): Flake {
    const L = LAYERS[layer];
    return {
      x: Math.random() * this.w, y: anywhere ? Math.random() * this.h : -20,
      r: L.r[0] + Math.random() * (L.r[1] - L.r[0]), a: L.a[0] + Math.random() * (L.a[1] - L.a[0]),
      layer, ph: Math.random() * Math.PI * 2, vx: 0, vy: 0, life: 1,
    };
  }

  /** A puff of powder thrown up from a point (0–1 of the screen). */
  puff(px: number, py: number, n = 46) {
    for (let i = 0; i < n * (this.light ? 0.5 : 1); i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
      const sp = 120 + Math.random() * 560;
      this.burst.push({
        x: px * this.w + (Math.random() - 0.5) * 80, y: py * this.h + (Math.random() - 0.5) * 30,
        r: 1.5 + Math.random() * 7, a: 0.6 + Math.random() * 0.4, layer: 2, ph: 0,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 1,
      });
    }
  }

  /** A few flakes hit the lens, sit there, then melt into droplets. */
  splat(n = 5) {
    if (this.light) return;
    for (let i = 0; i < n; i++)
      this.lens.push({
        x: this.w * (0.08 + Math.random() * 0.84), y: this.h * (0.1 + Math.random() * 0.8),
        r: 10 + Math.random() * 26, age: 0, hold: 0.7 + Math.random() * 0.8, melt: 2 + Math.random() * 1.5,
      });
  }

  step(dt: number, wx: Weather, scrollVel: number, now: number) {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    const push = Math.max(-1, Math.min(1, scrollVel / 3000));
    // the cursor's wind dies away quickly
    this.mvx *= 1 - Math.min(1, dt * 6);
    this.mvy *= 1 - Math.min(1, dt * 6);
    const streak = Math.min(1, Math.max(0, (Math.abs(wx.wind) - 0.6) / 1) + Math.abs(push) * 0.6);
    const drawn = [0, 0, 0];
    const k = this.light ? 0.5 : 1;
    for (const f of this.flakes) {
      const L = LAYERS[f.layer], sp = L.speed * 60;
      let vx = wx.wind * sp + Math.sin(now * 0.0008 * (1 + f.layer) + f.ph) * L.sway * wx.drift;
      let vy = wx.fall * sp + push * sp * 0.8;
      if (this.mx > -900) {
        const dx = f.x - this.mx, dy = f.y - this.my, d2 = dx * dx + dy * dy;
        if (d2 < 22000) {
          const fall = 1 - d2 / 22000;
          f.vx += (this.mvx * 9 + dx * 0.8) * fall * (0.4 + f.layer * 0.3) * dt * 6;
          f.vy += (this.mvy * 9 + dy * 0.8) * fall * (0.4 + f.layer * 0.3) * dt * 6;
        }
      }
      f.vx *= 1 - Math.min(1, dt * 1.6);
      f.vy *= 1 - Math.min(1, dt * 1.6);
      vx += f.vx; vy += f.vy;
      f.x += vx * dt;
      f.y += vy * dt;
      if (f.y > h + 30 || f.y < -50 || f.x < -50 || f.x > w + 50) {
        Object.assign(f, this.make(f.layer, false));
        if (wx.wind < -0.5) { f.x = w + 20; f.y = Math.random() * h; }
        else if (push < -0.2) f.y = h + 20;
      }
      const limit = Math.round(L.count * k * wx.density);
      if (drawn[f.layer]++ >= limit) continue;
      const img = f.layer === 2 ? this.soft : this.sharp;
      const s = f.r * 2;
      ctx.globalAlpha = f.a;
      if (f.layer > 0 && streak > 0.05) {
        // at speed a flake is a short streak along its path
        const ang = Math.atan2(vy, vx), len = 1 + streak * (f.layer === 2 ? 5 : 7);
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(ang);
        ctx.drawImage(img, -s * len, -s, s * 2 * len, s * 2);
        ctx.restore();
      } else {
        ctx.drawImage(img, f.x - s, f.y - s, s * 2, s * 2);
      }
    }
    for (let i = this.burst.length - 1; i >= 0; i--) {
      const b = this.burst[i];
      b.vy += 380 * dt; b.vx *= 1 - 1.6 * dt; b.vy *= 1 - 1.2 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt * 0.9;
      if (b.life <= 0) { this.burst.splice(i, 1); continue; }
      const s = b.r * 2;
      ctx.globalAlpha = b.a * b.life;
      ctx.drawImage(this.sharp, b.x - s, b.y - s, s * 2, s * 2);
    }
    for (let i = this.lens.length - 1; i >= 0; i--) {
      const l = this.lens[i];
      l.age += dt;
      const end = l.hold + l.melt;
      if (l.age > end) { this.lens.splice(i, 1); continue; }
      const m = Math.max(0, (l.age - l.hold) / l.melt);
      // a soft flake first, then a droplet that slides a little and fades
      if (m < 1) {
        ctx.globalAlpha = 0.85 * (1 - Math.min(1, m * 2));
        ctx.drawImage(this.soft, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      }
      if (m > 0) {
        ctx.globalAlpha = Math.min(1, m * 3) * (1 - Math.max(0, (m - 0.6) / 0.4));
        const r = l.r * 0.8, y = l.y + m * m * 14;
        ctx.drawImage(this.drop, l.x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
  }
}
