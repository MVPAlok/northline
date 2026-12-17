/**
 * The mountain's sound, synthesised live (off until you turn it on):
 * wind that rises with speed, skis hissing through each turn as you scroll,
 * a soft crunch on landing, and silence at the top of the jump.
 */
type Fn = (on: boolean) => void;

class Sound {
  on = false;
  private ac: AudioContext | null = null;
  private master!: GainNode;
  private wind!: GainNode;
  private windF!: BiquadFilterNode;
  private hiss!: GainNode;
  private noise!: AudioBuffer;
  private subs = new Set<Fn>();
  private carve = 0;

  subscribe(fn: Fn) { this.subs.add(fn); fn(this.on); return () => void this.subs.delete(fn); }

  async toggle() {
    if (!this.ac) this.build();
    this.on = !this.on;
    if (this.on) await this.ac!.resume();
    this.master.gain.setTargetAtTime(this.on ? 1 : 0, this.ac!.currentTime, 0.25);
    this.subs.forEach((f) => f(this.on));
  }

  private build() {
    const ac = (this.ac = new AudioContext());
    this.master = ac.createGain(); this.master.gain.value = 0; this.master.connect(ac.destination);
    const len = ac.sampleRate * 3;
    this.noise = ac.createBuffer(1, len, ac.sampleRate);
    const d = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = b * 3.5 + w * 0.15; }
    const loop = () => { const s = ac.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(); return s; };
    // wind
    this.windF = ac.createBiquadFilter(); this.windF.type = "lowpass"; this.windF.frequency.value = 500; this.windF.Q.value = 0.7;
    this.wind = ac.createGain(); this.wind.gain.value = 0.05;
    loop().connect(this.windF).connect(this.wind).connect(this.master);
    // skis on snow
    const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 0.9;
    this.hiss = ac.createGain(); this.hiss.gain.value = 0;
    loop().connect(bp).connect(this.hiss).connect(this.master);
  }

  /** Called every frame: speed 0–1, the film time, whether the run is on screen, and whether she is in the air. */
  update(dt: number, speed: number, onSlope: boolean, airborne: boolean, visible: boolean) {
    if (!this.ac || !this.on) return;
    const t = this.ac.currentTime;
    const quiet = airborne ? 0.12 : 1;
    const v = visible ? 1 : 0.25;
    this.wind.gain.setTargetAtTime((0.05 + speed * 0.32) * quiet * v, t, 0.15);
    this.windF.frequency.setTargetAtTime(380 + speed * 1900, t, 0.2);
    // each turn: the hiss swells and falls
    this.carve += dt * (1.2 + speed * 3.5);
    const turn = 0.5 + 0.5 * Math.sin(this.carve * Math.PI);
    this.hiss.gain.setTargetAtTime(onSlope && !airborne ? speed * (0.06 + turn * 0.16) * v : 0, t, 0.06);
  }

  /** Powder: a short soft burst. */
  crunch(strength = 1) {
    if (!this.ac || !this.on) return;
    const ac = this.ac, t = ac.currentTime;
    const s = ac.createBufferSource(); s.buffer = this.noise;
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.5);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * strength, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random() * 2); s.stop(t + 0.8);
  }
}

export const sound = new Sound();
