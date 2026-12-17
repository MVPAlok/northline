/**
 * The film, drawn on the GPU. Two neighbouring frames are blended so slow scrolling stays smooth,
 * the picture is graded as the run goes on, and the headline layer is keyed into the sky —
 * the words sit behind the peaks, the clouds and her.
 */
const VERT = `#version 300 es
in vec2 p;
out vec2 vUv;
void main() { vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uA, uB, uText, uEmb;
uniform float uMix, uBlur, uBloom, uTime, uCarve, uGrain, uCap, uEmbOn;
uniform vec2 uRes, uImg, uSun;
uniform vec4 uGrade;

vec2 cover(vec2 uv) {
  float sr = uRes.x / uRes.y, ir = uImg.x / uImg.y;
  vec2 s = sr > ir ? vec2(1.0, ir / sr) : vec2(sr / ir, 1.0);
  return (uv - 0.5) * s + 0.5;
}
vec3 film(vec2 uv) { vec2 c = cover(uv); return mix(texture(uA, c).rgb, texture(uB, c).rgb, uMix); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(vec2(i, 1.7)), hash(vec2(i + 1.0, 1.7)), f * f * (3.0 - 2.0 * f)); }

// how much a pixel is open sky: blue clearly above red, and bright enough (white clouds and blue-grey snow are not)
float skyOf(vec3 c) {
  float b = c.b - max(c.r * 0.92, c.g * 0.72);
  return smoothstep(0.13, 0.26, c.b - c.r) * smoothstep(0.42, 0.6, c.b) * smoothstep(0.02, 0.1, b);
}

void main() {
  vec2 uv = vUv;
  vec3 col;
  if (uBlur > 0.0005) {
    // speed: the picture streams outward from just below the centre
    vec2 d = uv - vec2(0.5, 0.56);
    col = vec3(0.0);
    for (int i = 0; i < 9; i++) col += film(uv - d * uBlur * (float(i) / 8.0));
    col /= 9.0;
  } else {
    col = film(uv);
  }

  // the sky key, softened by its neighbours, and only in the upper part of the frame
  vec2 e = 2.0 / uRes;
  float sky = (skyOf(film(uv)) * 2.0 + skyOf(film(uv + vec2(e.x, 0.0))) + skyOf(film(uv - vec2(e.x, 0.0)))
             + skyOf(film(uv + vec2(0.0, e.y))) + skyOf(film(uv - vec2(0.0, e.y)))) / 6.0;
  sky *= 1.0 - smoothstep(0.62, 0.86, uv.y);

  // headlines, behind everything but the sky; snow settles along the tops of the letters
  vec4 t = texture(uText, uv);
  if (t.a > 0.001) {
    float capH = (2.0 + 5.0 * noise(uv.x * uRes.x * 0.06)) * uCap / uRes.y;
    float above = texture(uText, uv - vec2(0.0, capH)).a;
    float cap = clamp(t.a - above, 0.0, 1.0);
    vec3 ink = t.rgb / max(t.a, 0.001);
    col = mix(col, ink, t.a * sky);
    col = mix(col, vec3(0.97, 0.985, 1.0), cap * sky * 0.95);
  }

  // the closing line, pressed into the snow: grooves lit from the top left, revealed left to right
  if (uEmbOn > 0.5) {
    vec2 f = 1.6 / uRes;
    float h = texture(uEmb, uv).a;
    float hx = texture(uEmb, uv + vec2(f.x, 0.0)).a - texture(uEmb, uv - vec2(f.x, 0.0)).a;
    float hy = texture(uEmb, uv + vec2(0.0, f.y)).a - texture(uEmb, uv - vec2(0.0, f.y)).a;
    float rev = smoothstep(uv.x - 0.04, uv.x + 0.02, uCarve * 1.08 - 0.02);
    col = mix(col, col * vec3(0.72, 0.8, 0.93), h * 0.6 * rev);
    col += vec3(1.0) * clamp(hx + hy, 0.0, 1.0) * 0.55 * rev;
    col -= vec3(0.36, 0.3, 0.2) * clamp(-(hx + hy), 0.0, 1.0) * 0.55 * rev;
  }

  // grade
  col *= uGrade.x;
  col = (col - 0.5) * uGrade.y + 0.5;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uGrade.z);
  col += vec3(0.045, 0.012, -0.05) * uGrade.w;

  // the sun at the top of the jump
  if (uBloom > 0.001) {
    vec2 c = cover(uv);
    vec2 d = (c - uSun) * vec2(uImg.x / uImg.y, 1.0);
    float r = dot(d, d);
    col += vec3(1.0, 0.86, 0.62) * uBloom * (exp(-r * 9.0) * 0.55 + exp(-r * 70.0) * 0.6);
  }

  // lens: a soft edge and fine grain
  vec2 v = uv - 0.5;
  col *= 1.0 - 0.22 * pow(clamp(length(v * vec2(1.1, 1.25)) * 1.35, 0.0, 1.0), 2.4);
  col += (hash(uv * uRes + fract(uTime) * 91.7) - 0.5) * uGrain;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export type FilmUniforms = {
  mix: number; blur: number; bloom: number; time: number; carve: number; cap: number;
  grade: [number, number, number, number]; sun: [number, number]; emboss: boolean;
};

export class FilmGL {
  private gl: WebGL2RenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private tex: WebGLTexture[] = [];
  private img = [16, 9];
  aIdx = -1;
  bIdx = -1;
  /** Forget the uploaded frames (after a resize or context loss). */
  reset() { this.aIdx = this.bIdx = -1; this.aSrc = this.bSrc = null; }

  static create(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "high-performance" });
    return gl ? new FilmGL(gl) : null;
  }

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["uA", "uB", "uText", "uEmb", "uMix", "uBlur", "uBloom", "uTime", "uCarve", "uGrain", "uCap", "uEmbOn", "uRes", "uImg", "uSun", "uGrade"])
      this.u[n] = gl.getUniformLocation(prog, n);
    for (let i = 0; i < 4; i++) {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      this.tex.push(t);
    }
    gl.uniform1i(this.u.uA, 0);
    gl.uniform1i(this.u.uB, 1);
    gl.uniform1i(this.u.uText, 2);
    gl.uniform1i(this.u.uEmb, 3);
  }

  private upload(unit: number, src: TexImageSource) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[unit]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit >= 2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }

  private aSrc: unknown = null;
  private bSrc: unknown = null;

  /** The two frames either side of the film time. Re-uploads only what changed (a frame still loading may be a stand-in). */
  setFrames(a: number, aImg: TexImageSource & { width: number; height: number }, b: number, bImg: TexImageSource) {
    if (a === this.bIdx && aImg === this.bSrc && a !== this.aIdx) {
      // moving forward by one: the old "next" becomes "this" — swap the textures instead of re-uploading
      [this.tex[0], this.tex[1]] = [this.tex[1], this.tex[0]];
      this.aIdx = a; this.aSrc = aImg;
      this.bIdx = -1; this.bSrc = null;
    } else if (b === this.aIdx && bImg === this.aSrc && b !== this.bIdx) {
      [this.tex[0], this.tex[1]] = [this.tex[1], this.tex[0]];
      this.bIdx = b; this.bSrc = bImg;
      this.aIdx = -1; this.aSrc = null;
    }
    if (a !== this.aIdx || aImg !== this.aSrc) { this.upload(0, aImg); this.aIdx = a; this.aSrc = aImg; }
    if (b !== this.bIdx || bImg !== this.bSrc) { this.upload(1, bImg); this.bIdx = b; this.bSrc = bImg; }
    this.img = [aImg.width, aImg.height];
  }

  setText(c: HTMLCanvasElement) { this.upload(2, c); }
  setEmboss(c: HTMLCanvasElement) { this.upload(3, c); }

  draw(w: number, h: number, U: FilmUniforms, grain: number) {
    const gl = this.gl, u = this.u;
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[0]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex[1]);
    gl.uniform1f(u.uMix, U.mix);
    gl.uniform1f(u.uBlur, U.blur);
    gl.uniform1f(u.uBloom, U.bloom);
    gl.uniform1f(u.uTime, U.time);
    gl.uniform1f(u.uCarve, U.carve);
    gl.uniform1f(u.uGrain, grain);
    gl.uniform1f(u.uCap, U.cap);
    gl.uniform1f(u.uEmbOn, U.emboss ? 1 : 0);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform2f(u.uImg, this.img[0], this.img[1]);
    gl.uniform2f(u.uSun, U.sun[0], U.sun[1]);
    gl.uniform4f(u.uGrade, ...U.grade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
