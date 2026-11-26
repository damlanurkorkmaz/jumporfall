/** Oyun motoru: kutu sıraları, zıplama, düşme, kamera ve çizim. */
import { CHARS, charImage, type CharId } from "./chars";
import { coinImage } from "./coin";
import { fallVoice, sfx, vibrate } from "./audio";

export interface LevelDef { rows: number; cols: number; coins?: number; move?: boolean; time?: number; fog?: number; quake?: boolean; }

export const LEVELS: LevelDef[] = [
  { rows: 5, cols: 3 },
  { rows: 7, cols: 3 },
  { rows: 7, cols: 4 },
  { rows: 8, cols: 3, coins: 0.6 },
  { rows: 7, cols: 3, move: true },
  { rows: 8, cols: 3, time: 40 },
  { rows: 8, cols: 3, fog: 2 },
  { rows: 8, cols: 3, quake: true },
  { rows: 10, cols: 4, move: true, fog: 3 },
  { rows: 12, cols: 4, time: 80, quake: true },
];

/** Yıldız sınırları: en çok bu kadar düşüşle 3 / 2 yıldız. */
export const starLimits = (L: LevelDef) => [Math.ceil(L.rows * 0.4), L.rows] as const;
export const starsFor = (L: LevelDef, falls: number) => { const [a, b] = starLimits(L); return falls <= a ? 3 : falls <= b ? 2 : 1; };

interface Box { solid: boolean; known: boolean; kAt: number; bt: number; coin: boolean; cp: number; }
interface BoxRow { type: "box"; cols: number; boxes: Box[]; move: number; ph: number; spd: number; }
interface PlatRow { type: "plat"; finish?: boolean; check?: boolean; }
type Row = BoxRow | PlatRow;
type State = "idle" | "jump" | "fall" | "win" | "over";

export interface GameEvents {
  hud(): void;
  toast(msg: { key: "checkpoint" | "checkpointHeart" | "timeUp" | "quake"; n?: number }): void;
  coin(): void;
  win(falls: number, seconds: number): void;
  over(distance: number): void;
}

const GAP = 1.7, CAMH = 2.3;
const BOX = ["#e6ae6e", "#b9783f", "#9a6233"];
const STONE = ["#9fb3bd", "#6f8692", "#5b707c"], FIN = ["#fbf6ea", "#c9c0ad", "#aea48f"], CHK = ["#9cc6e8", "#5f8db6", "#4a7399"];
type P3 = [number, number, number];

function mkBoxRow(cols: number, o: { coins?: number; move?: boolean }): BoxRow {
  const safe = Math.floor(Math.random() * cols), boxes: Box[] = [];
  for (let c = 0; c < cols; c++) boxes.push({ solid: c === safe, known: false, kAt: 0, bt: 0, coin: Math.random() < (o.coins ?? 0.25), cp: Math.random() * 6 });
  return { type: "box", cols, boxes, move: o.move ? 0.3 + Math.random() * 0.35 : 0, ph: Math.random() * 6.3, spd: 0.9 + Math.random() * 0.8 };
}

const STARS = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random() * 1.4 + 0.4]);
const CLOUDS = Array.from({ length: 9 }, (_, i) => [Math.random(), 0.08 + (i / 9) * 0.9, 40 + Math.random() * 90, 0.004 + Math.random() * 0.01]);

export class Game {
  mode: "level" | "endless";
  li: number;
  L: LevelDef;
  rows: Row[] = [{ type: "plat" }];
  pr = 0; pc = -1; px = 0; py = 0; pz = 0;
  state: State = "idle";
  falls = 0; check = 0; furthest = 0; hearts = 3; left = 0; elapsed = 0;
  camZ = -3.3; camX = 0; squash = 0; shake = -9; T = 0;
  demo: boolean;
  skin: CharId = "pofuduk";
  private anim: { t0: number; fx: number; fz: number; tr: number; tc: number; tx: number } = { t0: 0, fx: 0, fz: 0, tr: 0, tc: 0, tx: 0 };
  private parts: { x: number; y: number; vx: number; vy: number; l: number; c: string; s: number }[] = [];
  private demoT = 0;
  W = 0; H = 0; F = 0; HOR = 0;

  constructor(private ctx: CanvasRenderingContext2D, private ev: GameEvents, mode: "level" | "endless", li = 0, demo = false) {
    this.mode = mode; this.li = li; this.demo = demo;
    this.L = mode === "level" ? LEVELS[li] : { rows: 0, cols: 3 };
    this.left = this.L.time || 0;
    if (mode === "level") {
      for (let i = 0; i < this.L.rows; i++) this.rows.push(mkBoxRow(this.L.cols, this.L));
      this.rows.push({ type: "plat", finish: true });
    } else this.extend();
  }

  resize(W: number, H: number) { this.W = W; this.H = H; this.F = Math.min(W * 0.86, H * 0.52); this.HOR = H * 0.25; }

  private extend() {
    while (this.rows.length < this.pr + 26) {
      const i = this.rows.length;
      this.rows.push(i % 12 === 0 ? { type: "plat", check: true } : mkBoxRow(i > 24 ? 4 : 3, { move: i > 36 && Math.random() < 0.45, coins: 0.25 }));
    }
  }

  private spc = (n: number) => (n >= 4 ? 1.02 : 1.3);
  rowX(i: number, c: number): number {
    const r = this.rows[i]; if (!r || r.type !== "box") return 0;
    return (c - (r.cols - 1) / 2) * this.spc(r.cols) + (r.move ? Math.sin(this.T * r.spd + r.ph) * r.move : 0);
  }
  private vis = (b: Box) => b.known && (!this.L.fog || this.falls - b.kAt < this.L.fog);

  /** Ekrana dokunuş: dokunulan x'e en yakın kutuya zıpla. */
  tap(sx: number) {
    if (this.demo || this.state !== "idle") return;
    const nr = this.pr + 1, row = this.rows[nr]; if (!row) return;
    let tc = -1;
    if (row.type === "box") {
      const p = this.P(0, 0, nr * GAP); if (!p) return;
      let bd = 1e9;
      for (let c = 0; c < row.cols; c++) { const d = Math.abs(this.W / 2 + (this.rowX(nr, c) - this.camX) * p[2] - sx); if (d < bd) { bd = d; tc = c; } }
    }
    this.jump(nr, tc);
  }
  /** Klavye: sütun numarasıyla zıpla. */
  key(col: number) {
    if (this.demo || this.state !== "idle") return;
    const nr = this.pr + 1, row = this.rows[nr]; if (!row) return;
    if (row.type === "plat") return this.jump(nr, -1);
    if (col < row.cols) this.jump(nr, col);
  }
  get nextIsTarget() { return this.state === "idle" && !this.demo; }

  private jump(nr: number, tc: number) {
    this.state = "jump";
    this.anim = { t0: this.T, fx: this.px, fz: this.pz, tr: nr, tc, tx: Math.max(-1.4, Math.min(1.4, this.px)) };
    if (!this.demo) sfx("jump");
  }

  private land() {
    const a = this.anim; this.pr = a.tr; this.pc = a.tc; this.squash = 1;
    const row = this.rows[this.pr], live = !this.demo;
    if (row.type === "plat") {
      if (live) sfx("land");
      if (row.finish) return this.win();
      this.check = this.pr; this.furthest = Math.max(this.furthest, this.pr);
      if (live) {
        if (this.mode === "endless" && this.hearts < 3) { this.hearts++; this.ev.toast({ key: "checkpointHeart" }); }
        else this.ev.toast({ key: "checkpoint" });
      }
      this.state = "idle"; if (this.mode === "endless") this.extend(); this.ev.hud(); return;
    }
    const b = row.boxes[this.pc], p = this.P(this.px, 0, this.pz);
    if (b.solid) {
      if (live) sfx("land");
      b.known = true; b.kAt = this.falls; b.bt = this.T;
      if (p) this.burst(p[0], p[1] - p[2] * 0.2, "#bff5d8", 10);
      if (b.coin) { b.coin = false; if (live) { this.ev.coin(); sfx("coin"); } if (p) this.burst(p[0], p[1] - p[2] * 0.6, "#ffd23f", 14); }
      this.state = "idle"; this.furthest = Math.max(this.furthest, this.pr);
      if (this.mode === "endless") this.extend();
      this.ev.hud();
    } else {
      this.falls++; b.known = true; b.kAt = this.falls; b.bt = this.T;
      if (b.coin) { b.coin = false; if (live) { this.ev.coin(); sfx("coin"); } if (p) this.burst(p[0], p[1] - p[2] * 0.6, "#ffd23f", 14); } // çürük kutudaki altın da alınır
      this.state = "fall"; this.anim.t0 = this.T;
      if (live) {
        sfx("crash"); vibrate("fall");
        setTimeout(() => fallVoice(CHARS.find((c) => c.id === this.skin)?.voice ?? 1), 90); // kutu çöktükten hemen sonra
      }
      if (p) this.burst(p[0], p[1], "#c98a52", 22);
      this.ev.hud();
    }
  }

  private respawn() {
    if (this.mode === "endless" && !this.demo) {
      this.hearts--;
      if (this.hearts <= 0) { this.state = "over"; this.ev.hud(); this.ev.over(this.furthest); return; }
    }
    this.pr = this.check; this.pc = -1; this.px = 0; this.py = 0; this.pz = this.pr * GAP; this.state = "idle";
    if (this.L.quake && !this.demo) this.quake();
    this.ev.hud();
  }

  private quake() {
    const c: number[] = [];
    for (let i = 1; i < Math.min(this.rows.length, this.furthest + 3); i++) { const r = this.rows[i]; if (r.type === "box" && r.boxes.some((b) => b.known)) c.push(i); }
    if (!c.length) return;
    const i = c[Math.floor(Math.random() * c.length)], r = this.rows[i] as BoxRow, ns = Math.floor(Math.random() * r.cols);
    r.boxes.forEach((b, j) => { b.solid = j === ns; b.known = false; b.bt = 0; });
    this.shake = this.T; vibrate("quake"); sfx("quake"); this.ev.toast({ key: "quake", n: i });
  }

  private timeout() {
    this.rows = this.rows.map((r) => (r.type === "box" ? mkBoxRow(r.cols, { ...this.L, coins: 0.12 }) : r));
    Object.assign(this, { pr: 0, pc: -1, px: 0, pz: 0, check: 0, furthest: 0, left: this.L.time, shake: this.T });
    sfx("quake"); this.ev.toast({ key: "timeUp" }); this.ev.hud();
  }

  private win() {
    this.state = "win"; sfx("win"); this.confetti();
    setTimeout(() => this.ev.win(this.falls, Math.round(this.elapsed)), 1100);
  }

  /* ---------- güncelleme ---------- */
  update(dt: number, paused: boolean) {
    if (paused) return;
    this.T += dt;
    if (this.state === "jump") {
      const a = this.anim, k = Math.min(1, (this.T - a.t0) / 0.38), tx = a.tc < 0 ? a.tx : this.rowX(a.tr, a.tc);
      this.px = a.fx + (tx - a.fx) * k; this.pz = a.fz + (a.tr * GAP - a.fz) * k; this.py = Math.sin(Math.PI * k) * 1.05;
      if (k >= 1) { this.py = 0; this.land(); }
    } else if (this.state === "fall") {
      const k = this.T - this.anim.t0; this.py = -k * k * 9; if (this.pc >= 0) this.px = this.rowX(this.pr, this.pc);
      if (k > 1.1) this.respawn();
    } else if (this.state === "idle" || this.state === "win") {
      if (this.pc >= 0) this.px = this.rowX(this.pr, this.pc);
      this.py = this.state === "win" ? Math.abs(Math.sin(this.T * 7)) * 0.35 : 0;
    }
    this.squash = Math.max(0, this.squash - dt * 5);
    if (!this.demo && this.state !== "win" && this.state !== "over") this.elapsed += dt;
    if (!this.demo && this.L.time && (this.state === "idle" || this.state === "jump")) {
      this.left = Math.max(0, this.left - dt);
      if (this.left <= 0 && this.state === "idle") this.timeout();
    }
    const back = this.camZ > this.pz - 3.3 + 0.5;
    this.camZ += (this.pz - 3.3 - this.camZ) * Math.min(1, dt * (back ? 2.2 : 6));
    this.camX += (this.px * 0.35 - this.camX) * Math.min(1, dt * 4);
    for (const p of this.parts) { p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt * 0.9; }
    this.parts = this.parts.filter((p) => p.l > 0 && p.y < this.H + 20);
    if (this.demo && this.state === "idle") {
      this.demoT += dt;
      if (this.demoT > 0.9) {
        this.demoT = 0;
        const nr = this.pr + 1, r = this.rows[nr];
        if (r) { let c = -1; if (r.type === "box") { const s = r.boxes.findIndex((b) => b.solid); c = Math.random() < 0.72 ? s : Math.floor(Math.random() * r.cols); } this.jump(nr, c); }
      }
    }
  }

  /* ---------- çizim ---------- */
  private P(x: number, y: number, z: number): P3 | null {
    const dz = z - this.camZ; if (dz < 0.3) return null;
    const s = this.F / dz; return [this.W / 2 + (x - this.camX) * s, this.HOR + (CAMH - y) * s, s];
  }
  private poly(pts: ([number, number] | P3)[], fill: string, st?: string) {
    const c = this.ctx; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    c.fillStyle = fill; c.fill(); if (st) { c.strokeStyle = st; c.lineWidth = 1; c.stroke(); }
  }
  private cube(x: number, z: number, w: number, d: number, h: number, y: number, col: string[]): P3[] | null {
    const hw = w / 2, hd = d / 2;
    const a = this.P(x - hw, y, z - hd), b = this.P(x + hw, y, z - hd), cc = this.P(x + hw, y, z + hd), e = this.P(x - hw, y, z + hd);
    if (!a || !b || !cc || !e) return null;
    const a2 = this.P(x - hw, y - h, z - hd)!, b2 = this.P(x + hw, y - h, z - hd)!, c2 = this.P(x + hw, y - h, z + hd)!, e2 = this.P(x - hw, y - h, z + hd)!;
    if (x + hw < this.camX) this.poly([b, cc, c2, b2], col[2]); else if (x - hw > this.camX) this.poly([e, a, a2, e2], col[2]);
    this.poly([a, b, b2, a2], col[1], "rgba(50,25,8,.25)"); this.poly([a, b, cc, e], col[0], "rgba(50,25,8,.25)");
    return [a, b, cc, e];
  }

  private drawBox(i: number, c: number, r: BoxRow) {
    const ctx = this.ctx, x = this.rowX(i, c), z = i * GAP, w = this.spc(r.cols) * 0.8, b = r.boxes[c];
    if (this.vis(b) && !b.solid) {
      // Kapakları açılmış, dibi yırtılmış boş koli. k: 0 → kapaklar kapalı, 1 → tamamen açık
      const k = b.bt ? Math.min(1, (this.T - b.bt) / 0.3) : 1;
      this.drawOpenBox(x, z, w, 1 - Math.pow(1 - k, 3));
      return;
    }
    const t = this.cube(x, z, w, w, 0.55, 0, BOX); if (!t) return;
    const tp = [this.P(x - w * 0.07, 0, z - w / 2), this.P(x + w * 0.07, 0, z - w / 2), this.P(x + w * 0.07, 0, z + w / 2), this.P(x - w * 0.07, 0, z + w / 2)];
    if (tp.every(Boolean) && !this.vis(b)) this.poly(tp as P3[], "rgba(255,226,170,.55)");
    if (!this.demo && i === this.pr + 1 && this.state === "idle") {
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + 0.35 * Math.sin(this.T * 5)})`; ctx.lineWidth = 2.5; ctx.beginPath();
      t.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
    }
    if (this.vis(b)) this.drawRibbon(x, z, w, this.T - b.bt);
    if (b.coin) {
      const p = this.P(x, 0.42 + Math.sin(this.T * 3 + b.cp) * 0.07, z);
      const ci = coinImage();
      if (p && ci.complete) {
        // Dönen altın: genişliği kosinüsle daralıp genişler
        const size = 0.34 * p[2], sx = Math.max(0.08, Math.abs(Math.cos(this.T * 2.2 + b.cp)));
        ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(sx, 1);
        ctx.drawImage(ci, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }
  }

  /** Doğru kutu: yeşil kurdeleyle paketlenir, ortasında fiyonk. since: paketlemeden bu yana geçen süre (sn). */
  private drawRibbon(x: number, z: number, w: number, since: number) {
    const ctx = this.ctx, hw = w / 2, rw = w * 0.075, h = 0.55, G = "#3fb27f", GD = "#2a8a5f";
    const k = Math.max(0, Math.min(1, since / 0.3));
    const q = (pts: (P3 | null)[], fill: string) => { if (pts.every(Boolean)) this.poly(pts as P3[], fill, "rgba(20,70,45,.5)"); };
    const P = (a: number, b: number, c: number) => this.P(a, b, c);
    // Kurdele merkezden kenarlara doğru sarılır
    const r = hw * k;
    q([P(x - rw, 0, z - r), P(x + rw, 0, z - r), P(x + rw, 0, z + r), P(x - rw, 0, z + r)], G);
    q([P(x - r, 0, z - rw), P(x + r, 0, z - rw), P(x + r, 0, z + rw), P(x - r, 0, z + rw)], G);
    if (k >= 1) {
      q([P(x - rw, 0, z - hw), P(x + rw, 0, z - hw), P(x + rw, -h, z - hw), P(x - rw, -h, z - hw)], GD); // ön yüzden aşağı
      if (x + hw < this.camX) q([P(x + hw, 0, z - rw), P(x + hw, 0, z + rw), P(x + hw, -h, z + rw), P(x + hw, -h, z - rw)], GD);
      else if (x - hw > this.camX) q([P(x - hw, 0, z + rw), P(x - hw, 0, z - rw), P(x - hw, -h, z - rw), P(x - hw, -h, z + rw)], GD);
    }
    // Fiyonk: geri yaylanarak büyür
    const c = P(x, 0, z); if (!c) return;
    const kb = Math.max(0, Math.min(1, (since - 0.15) / 0.35)), c1 = 1.70158;
    const pop = kb <= 0 ? 0 : 1 + (c1 + 1) * Math.pow(kb - 1, 3) + c1 * Math.pow(kb - 1, 2);
    if (pop <= 0) return;
    const sz = c[2] * w * 0.2 * pop;
    ctx.save(); ctx.translate(c[0], c[1] - sz * 0.15);
    ctx.lineWidth = Math.max(1, sz * 0.09); ctx.strokeStyle = "#1f5c3d"; ctx.lineJoin = "round";
    for (const d of [-1, 1]) { // kuyruklar
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(d * sz * 0.45, sz * 0.75); ctx.lineTo(d * sz * 0.2, sz * 0.62); ctx.lineTo(d * sz * 0.05, sz * 0.8); ctx.closePath();
      ctx.fillStyle = GD; ctx.fill(); ctx.stroke();
    }
    for (const d of [-1, 1]) { // ilmekler
      ctx.beginPath(); ctx.ellipse(d * sz * 0.52, -sz * 0.22, sz * 0.55, sz * 0.34, d * -0.45, 0, Math.PI * 2);
      ctx.fillStyle = G; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(d * sz * 0.5, -sz * 0.22, sz * 0.24, sz * 0.13, d * -0.45, 0, Math.PI * 2);
      ctx.fillStyle = GD; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, -sz * 0.08, sz * 0.22, 0, Math.PI * 2); ctx.fillStyle = "#4fd093"; ctx.fill(); ctx.stroke(); // düğüm
    ctx.beginPath(); ctx.arc(-sz * 0.06, -sz * 0.14, sz * 0.07, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fill();
    ctx.restore();
  }

  /**
   * Üstüne basılınca çöken boş koli. k: 0 → kapalı kutu, 1 → tamamen çökmüş.
   * Üst kenarlar içe eğilir ve ön kenar ortadan göçer; kapaklar içeri doğru katlanıp
   * kolinin içine sarkar; dibi yırtılır.
   */
  private drawOpenBox(x: number, z: number, w: number, k: number) {
    const ctx = this.ctx, hw = w / 2, hd = w / 2, h = 0.55;
    const P = (a: number, b: number, c: number) => this.P(a, b, c);
    const quad = (pts: (P3 | null)[], fill: string, edge = true) => { if (pts.every(Boolean)) this.poly(pts as P3[], fill, edge ? "rgba(50,25,8,.4)" : undefined); };
    // Ağız: köşeler içe çekilir, ağız biraz alçalır, ön kenarın ortası göçer
    const ins = 0.1 * w * k, yt = -0.06 * k, dent = -0.16 * h * k, sag = -0.07 * h * k;
    const A3: P3 = [x - hw + ins, yt, z - hd + ins], B3: P3 = [x + hw - ins, yt, z - hd + ins];
    const C3: P3 = [x + hw - ins, yt, z + hd - ins], E3: P3 = [x - hw + ins, yt, z + hd - ins];
    const M3: P3 = [x, yt + dent, z - hd + ins * 1.6], N3: P3 = [x, yt + sag, z + hd - ins];
    const A = P(...A3), B = P(...B3), C = P(...C3), E = P(...E3), M = P(...M3), N = P(...N3);
    const Ab = P(x - hw, -h, z - hd), Bb = P(x + hw, -h, z - hd), Cb = P(x + hw, -h, z + hd), Eb = P(x - hw, -h, z + hd);
    if (!A || !B || !C || !E || !M || !N || !Ab || !Bb || !Cb || !Eb) return;
    const mouth: P3[] = [A, M, B, C, N, E];

    // Kapak: menteşe kenarından (h1-h2) merkeze doğru uzanır; k arttıkça içeri ve aşağı katlanır
    const theta = k * 1.35; // 0 → düz, ~77° → içe sarkık
    const flap = (h1: P3, h2: P3, inward: [number, number], len: number, fill: string) => {
      const dx = inward[0] * len * Math.cos(theta), dz = inward[1] * len * Math.cos(theta), dy = -len * Math.sin(theta);
      quad([P(...h1), P(...h2), P(h2[0] + dx, h2[1] + dy, h2[2] + dz), P(h1[0] + dx, h1[1] + dy, h1[2] + dz)], fill);
    };

    // 1) İç kısım: ağzın içine kırpılır
    this.poly(mouth, "#6e4220");
    ctx.save();
    ctx.beginPath(); mouth.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
    quad([E, N, C, Cb, Eb], "#8a5528", false); // içteki arka duvar
    this.poly([Ab, Bb, Cb, Eb], "#140b05"); // yırtılmış dip
    // Yırtık karton dişleri (arka alt kenar)
    ctx.fillStyle = "#a8683a"; ctx.beginPath(); ctx.moveTo(Eb[0], Eb[1]);
    for (let i = 1; i <= 8; i++) { const u = i / 8, px = Eb[0] + (Cb[0] - Eb[0]) * u, py = Eb[1] + (Cb[1] - Eb[1]) * u; ctx.lineTo(px - (Cb[0] - Eb[0]) / 16, py + (i % 2 ? 1 : 0.35) * Eb[2] * 0.06); ctx.lineTo(px, py); }
    ctx.lineTo(Cb[0], Cb[1] - Eb[2] * 0.02); ctx.lineTo(Eb[0], Eb[1] - Eb[2] * 0.02); ctx.closePath(); ctx.fill();
    // İçe sarkan kapaklar: arka (bize bakar, açık), yanlar (gölgede), ön (arkası görünür, koyu)
    const lenZ = hd - ins, lenX = hw - ins;
    flap(E3, C3, [0, -1], lenZ, "#d39a58");
    flap(A3, E3, [1, 0], lenX, "#b07038");
    flap(C3, B3, [-1, 0], lenX, "#b07038");
    flap(A3, M3, [0, 1], lenZ, "#9a6233");
    flap(M3, B3, [0, 1], lenZ, "#9a6233");
    ctx.restore();

    // 2) Dış duvarlar: alt kenar tam, üst kenar içe eğik; ön duvar ortadan göçük
    if (x + hw < this.camX) quad([B, C, Cb, Bb], "#9a6233");
    else if (x - hw > this.camX) quad([E, A, Ab, Eb], "#9a6233");
    quad([A, M, B, Bb, Ab], "#b9783f");
    // Göçük kırışığı: ortadan aşağı inen iki kıvrım
    if (k > 0.05) {
      const m1 = P(x - w * 0.12, -h * 0.55, z - hd + ins * 0.4), m2 = P(x + w * 0.1, -h * 0.5, z - hd + ins * 0.4);
      if (m1 && m2) {
        ctx.strokeStyle = `rgba(90,50,20,${0.55 * k})`; ctx.lineWidth = Math.max(1, A[2] * 0.02);
        ctx.beginPath(); ctx.moveTo(M[0], M[1]); ctx.lineTo(m1[0], m1[1]); ctx.moveTo(M[0], M[1]); ctx.lineTo(m2[0], m2[1]); ctx.stroke();
        quad([A, M, m1], "rgba(255,226,170,.18)", false);
      }
    }
    // 3) Karton kalınlığı: ağzın açık renkli kenarı
    ctx.strokeStyle = "#f0c58a"; ctx.lineWidth = Math.max(1.2, A[2] * 0.03);
    ctx.beginPath(); mouth.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
  }

  private drawPlat(i: number, r: PlatRow) {
    const z = i * GAP, t = this.cube(0, z, 4.6, 1.3, 0.75, 0, r.finish ? FIN : r.check ? CHK : STONE); if (!t) return;
    if (r.finish) for (let u = 0; u < 10; u++) for (let v = 0; v < 3; v++) if ((u + v) % 2) {
      const x0 = -2.3 + u * 0.46, z0 = z - 0.65 + v * 0.433;
      const q = [this.P(x0, 0, z0), this.P(x0 + 0.46, 0, z0), this.P(x0 + 0.46, 0, z0 + 0.433), this.P(x0, 0, z0 + 0.433)];
      if (q.every(Boolean)) this.poly(q as P3[], "#2b2b38");
    }
    if (r.finish || r.check) {
      const a = this.P(2.05, 0, z), b = this.P(2.05, 1.5, z), c = this.P(2.05, 1.05, z);
      if (a && b && c) {
        const ctx = this.ctx; ctx.strokeStyle = "#eee"; ctx.lineWidth = Math.max(2, a[2] * 0.05); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        const wv = Math.sin(this.T * 4) * 0.06 * b[2];
        this.poly([[b[0], b[1]], [b[0] - b[2] * 0.55, b[1] + b[2] * 0.18 + wv], [c[0], c[1]]], r.finish ? "#ff7a45" : "#3fd0b6");
      }
    }
  }

  private drawPlayer() {
    if (this.state === "over") return;
    const ctx = this.ctx, p = this.P(this.px, this.py, this.pz); if (!p) return;
    const [sx, sy, s] = p;
    if (this.state !== "fall" && this.py >= 0) {
      const sh = this.P(this.px, 0, this.pz);
      if (sh) { ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(sh[0], sh[1], (0.3 * sh[2]) / (1 + this.py), (0.09 * sh[2]) / (1 + this.py), 0, 0, 7); ctx.fill(); }
    }
    const img = charImage(this.skin); if (!img.complete) return;
    ctx.save();
    if (this.state === "fall") ctx.globalAlpha = Math.max(0, 1 - (this.T - this.anim.t0) / 1.1);
    const jumping = this.state === "jump";
    const kx = 1 + this.squash * 0.25 - (jumping ? 0.06 : 0), ky = 1 - this.squash * 0.22 + (jumping ? 0.1 : 0);
    const size = 0.86 * s; // 120 birimlik çizimin ekrandaki boyu
    ctx.translate(sx, sy); ctx.scale(kx, ky);
    ctx.drawImage(img, -size / 2, -size * 0.93, size, size);
    ctx.restore();
  }

  private background() {
    const { ctx, W, H, HOR } = this, h = HOR / H, g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#13294b"); g.addColorStop(h * 0.75, "#4a4f8e"); g.addColorStop(h, "#ffb07a"); g.addColorStop(Math.min(0.99, h + 0.12), "#8a3f7a"); g.addColorStop(1, "#1a0f2e");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    for (const [x, y, r] of STARS) if (y * H < HOR * 0.8) { ctx.globalAlpha = 0.4 + 0.4 * Math.sin(this.T * 2 + x * 40); ctx.beginPath(); ctx.arc(x * W, y * HOR, r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    const sg = ctx.createRadialGradient(W * 0.68, HOR, 4, W * 0.68, HOR, W * 0.35);
    sg.addColorStop(0, "rgba(255,230,170,.95)"); sg.addColorStop(0.15, "rgba(255,190,120,.5)"); sg.addColorStop(1, "rgba(255,150,100,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    for (const [x, y, r, sp] of CLOUDS) {
      const cx = (((x + this.T * sp) % 1.4) - 0.2) * W, cy = HOR + y * (H - HOR), rr = r * (0.5 + y);
      ctx.fillStyle = `rgba(255,200,220,${0.06 + y * 0.08})`;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(cx + k * rr * 0.8, cy + (k % 2) * rr * 0.15, rr, rr * 0.35, 0, 0, 7); ctx.fill(); }
    }
  }

  private burst(x: number, y: number, c: string, n: number) { for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 360, vy: -Math.random() * 320 - 60, l: 1, c, s: 3 + Math.random() * 5 }); }
  /** Rekor gibi anlar için konfeti yağdırır. */
  celebrate() { this.confetti(); }
  private confetti() { const cs = ["#ff7a45", "#ffd23f", "#3fd0b6", "#7b6cf6", "#fff"]; for (let i = 0; i < 90; i++) this.parts.push({ x: Math.random() * this.W, y: -20 - Math.random() * this.H * 0.4, vx: (Math.random() - 0.5) * 80, vy: Math.random() * 80, l: 2.5, c: cs[i % 5], s: 4 + Math.random() * 5 }); }

  draw() {
    const ctx = this.ctx; this.background(); ctx.save();
    if (this.T - this.shake < 0.6) { const a = (1 - (this.T - this.shake) / 0.6) * 10; ctx.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a); }
    const fogStart = this.L.fog ? 7 : 15; let drawn = false;
    for (let i = this.rows.length - 1; i >= 0; i--) {
      const z = i * GAP, dz = z - this.camZ; if (dz > 26 || dz < 0.3) continue;
      if (!drawn && z < this.pz + (this.state === "fall" ? 0.01 : -0.01)) { this.drawPlayer(); drawn = true; }
      const r = this.rows[i];
      // Geride kalan geniş platform kameranın önünü kapatmasın diye erken solar
      const near = r.type === "plat" ? (dz - 1.8) / 0.9 : (dz - 1) / 1.1;
      ctx.globalAlpha = Math.max(0, Math.min(1, 1 - (dz - fogStart) / 7, near));
      if (r.type === "plat") this.drawPlat(i, r);
      else [...r.boxes.keys()].sort((a, b) => Math.abs(this.rowX(i, b) - this.camX) - Math.abs(this.rowX(i, a) - this.camX)).forEach((c) => this.drawBox(i, c, r));
      ctx.globalAlpha = 1;
    }
    if (!drawn) this.drawPlayer();
    if (this.L.fog) {
      const fg = ctx.createLinearGradient(0, this.HOR - 20, 0, this.HOR + this.H * 0.25);
      fg.addColorStop(0, "rgba(230,220,240,.55)"); fg.addColorStop(1, "rgba(230,220,240,0)"); ctx.fillStyle = fg; ctx.fillRect(0, 0, this.W, this.H);
    }
    ctx.restore();
    for (const p of this.parts) { ctx.globalAlpha = Math.min(1, p.l); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s); }
    ctx.globalAlpha = 1;
  }
}
