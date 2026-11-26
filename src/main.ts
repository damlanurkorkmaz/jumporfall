// Yalnızca Latin ve Latin Genişletilmiş (ğ, ş, ı, İ) alt kümeleri: uygulama küçük kalır
import "@fontsource/baloo-2/latin-500.css";
import "@fontsource/baloo-2/latin-ext-500.css";
import "@fontsource/baloo-2/latin-700.css";
import "@fontsource/baloo-2/latin-ext-700.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/baloo-2/latin-ext-800.css";
import "./style.css";
import { Game, LEVELS, starLimits, starsFor } from "./game";
import { CHARS, RARITY_COLOR, charUrl, preloadChars, type CharId } from "./chars";
import { CHAR_TEXT, LEVEL_TEXT, lang, setLanguage, t, type LangSetting } from "./i18n";
import { defaultSave, loadSave, persist, restoreSave, todayKey, type SaveData } from "./save";
import { music, prefs, sfx, vibrate } from "./audio";
import { COIN_URL } from "./coin";

const VERSION = "1.0.0";
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const cv = $<HTMLCanvasElement>("#cv"), ctx = cv.getContext("2d")!;

let save: SaveData = loadSave();
let game: Game;
let scene: "menu" | "play" = "menu";
let paused = false;
let W = 0, H = 0;

/* ---------- kayıt ve ayarlar ---------- */
function applyPrefs() { prefs.sfx = save.sfx; prefs.music = save.music; prefs.vibration = save.vibration; }
const store = () => persist(save);

/* ---------- ekranlar ---------- */
type ScreenId = "menu" | "levels" | "intro" | "pause" | "result" | "record" | "shop" | "settings" | "daily" | "howto" | null;
let current: ScreenId = "menu";
function show(id: ScreenId) {
  current = id;
  document.querySelectorAll<HTMLElement>(".screen").forEach((s) => s.classList.toggle("on", s.id === "s-" + id));
  $("#hud").classList.toggle("on", scene === "play");
  if (id === "menu") { if (scene === "play" || !game?.demo) startDemo(); renderMenu(); }
  if (id === "levels") renderLevels();
  if (id === "shop") renderShop();
  if (id === "settings") renderSettings();
}

function coinsEverywhere() { document.querySelectorAll(".coin .coins-n").forEach((e) => (e.textContent = String(save.coins))); }

function renderMenu() {
  $("#logo").textContent = lang() === "tr" ? "Zıpla\nya da Düş" : "Jump\nor Fall";
  $("#m-best").textContent = String(save.best);
  $("#m-stars").textContent = `${Object.values(save.stars).reduce((a, b) => a + b, 0)}/${LEVELS.length * 3}`;
  $("#daily-badge").style.display = dailyReady() ? "" : "none";
  coinsEverywhere();
}

/* ---------- bölümler ---------- */
function levelMods(i: number): string[] {
  const L = LEVELS[i], m = [t("rows", { n: L.rows }), t("boxes", { n: L.cols })];
  if (L.move) m.push(t("modMove")); if (L.time) m.push(t("modTime", { n: L.time }));
  if (L.fog) m.push(t("modFog")); if (L.quake) m.push(t("modQuake")); if (L.coins) m.push(t("modBait"));
  return m;
}
function renderLevels() {
  const total = Object.values(save.stars).reduce((a, b) => a + b, 0);
  $("#lv-sub").textContent = t("levelsSub", { s: total, t: LEVELS.length * 3 });
  const grid = $("#lv-grid"); grid.textContent = "";
  LEVELS.forEach((_, i) => {
    const open = i < save.unlocked, st = save.stars[i] || 0, [name] = LEVEL_TEXT[lang()][i];
    const b = document.createElement("button"); b.className = "lv"; b.disabled = !open;
    b.innerHTML = `<div class="top"><span class="num"></span><span class="st"></span></div><div class="nm"></div><div class="md"></div>`;
    b.querySelector(".num")!.textContent = String(i + 1);
    const stEl = b.querySelector(".st")!;
    if (open) { stEl.textContent = "★".repeat(st); const s = document.createElement("s"); s.textContent = "★".repeat(3 - st); stEl.appendChild(s); }
    else stEl.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    b.querySelector(".nm")!.textContent = name;
    const mods = levelMods(i), special = mods.slice(2);
    b.querySelector(".md")!.textContent = (special.length ? special : mods).join(" · ");
    b.setAttribute("aria-label", `${t("levelN", { n: i + 1 })} ${name}${open ? "" : " – " + t("locked")}`);
    b.onclick = () => { sfx("tap"); openIntro(i); };
    grid.appendChild(b);
  });
}
let introLevel = 0;
function openIntro(i: number) {
  introLevel = i;
  const [name, desc] = LEVEL_TEXT[lang()][i], [a, b] = starLimits(LEVELS[i]);
  $("#i-num").textContent = String(i + 1);
  $("#i-kicker").textContent = t("levelN", { n: i + 1 });
  $("#i-name").textContent = name; $("#i-desc").textContent = desc;
  $("#i-rule").textContent = t("starRule", { a, b });
  const mods = $("#i-mods"); mods.textContent = "";
  levelMods(i).forEach((m) => { const s = document.createElement("span"); s.textContent = m; mods.appendChild(s); });
  show("intro");
}

/* ---------- oyun ---------- */
function makeGame(mode: "level" | "endless", li = 0, demo = false) {
  game = new Game(ctx, {
    hud: updateHUD,
    toast: (m) => toast(t(m.key, m.n !== undefined ? { n: m.n } : {})),
    coin: () => { save.coins++; store(); coinsEverywhere(); },
    win: onWin,
    over: onOver,
  }, mode, li, demo);
  game.skin = save.skin;
  game.resize(W, H);
  if (import.meta.env.DEV) (window as unknown as { __game: Game }).__game = game; // yalnızca geliştirme testleri için
}
function startDemo() { scene = "menu"; paused = false; makeGame("endless", 0, true); music(true, "menu"); }
function play(mode: "level" | "endless", li = 0) {
  makeGame(mode, li); scene = "play"; paused = false; show(null); updateHUD();
  $("#hint").classList.add("on"); music(true, "game");
}

function updateHUD() {
  if (scene !== "play" || !game) return;
  coinsEverywhere();
  if (game.mode === "level") {
    $("#h-title").textContent = `${game.li + 1}. ${LEVEL_TEXT[lang()][game.li][0]}`;
    $("#h-sub").textContent = `${t("falls", { n: game.falls })} · ${t("rowOf", { a: Math.min(game.furthest, game.L.rows), b: game.L.rows })}`;
  } else {
    const h = Math.max(0, game.hearts);
    $("#h-title").textContent = t("endless");
    const sub = $("#h-sub"); sub.textContent = `${"♥".repeat(h)}${"♡".repeat(3 - h)} · `;
    const d = document.createElement(recordShown ? "b" : "span"); d.textContent = t("distance", { n: game.furthest }); sub.appendChild(d);
    if (!recordShown && runBest > 0 && game.furthest > runBest && game.state !== "over") liveRecord(runBest, game.furthest);
  }
  $("#timer").style.display = game.L.time ? "flex" : "none";
}

function onWin(falls: number, secs: number) {
  if (scene !== "play") return;
  const li = game.li, st = starsFor(LEVELS[li], falls);
  save.stars[li] = Math.max(save.stars[li] || 0, st);
  save.unlocked = Math.max(save.unlocked, li + 2);
  store();
  $("#r-title").textContent = t("congrats");
  $("#r-sub").textContent = `${t("levelN", { n: li + 1 })} · ${LEVEL_TEXT[lang()][li][0]}`;
  const stars = $("#r-stars"); stars.className = "stars"; stars.textContent = "★".repeat(st);
  const off = document.createElement("s"); off.textContent = "★".repeat(3 - st); stars.appendChild(off);
  setStats([[falls, t("statFalls")], [coinsAtStart === null ? 0 : "+" + (save.coins - coinsAtStart), t("statCoins")], [fmtTime(secs), t("statTime")]]);
  $("#r-note").textContent = "";
  const next = $("#b-next"); next.style.display = li < LEVELS.length - 1 ? "" : "none"; next.textContent = t("next");
  next.onclick = () => { sfx("tap"); backToMenuScene(); openIntro(Math.min(LEVELS.length - 1, li + 1)); };
  $("#b-again").textContent = t("again");
  $("#b-again").onclick = () => { sfx("tap"); backToMenuScene(); openIntro(li); };
  show("result");
}
/* ---------- rekor kutlamaları ---------- */
let runBest = 0, recordShown = false;
/** Oyun sırasında eski rekor geçildiği an: oyunu durdurmadan 2 saniyelik kutlama. */
function liveRecord(prev: number, now: number) {
  recordShown = true;
  $("#lr-sub").textContent = t("recordRows", { a: prev, b: now });
  const el = $("#live-record"); el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
  game.celebrate(); sfx("win"); vibrate("light");
  setTimeout(() => el.classList.remove("on"), 2300);
  updateHUD();
}
/** Sonsuz mod rekorla bittiğinde: dönen ışıklar, kupa ve sayarak yükselen skor. */
let countTimer = 0;
function showRecord(dist: number, prev: number, coins: number) {
  $("#rr-stamp").textContent = t("plusRows", { n: dist - prev });
  $("#rr-stamp").style.display = prev > 0 ? "" : "none";
  $("#rr-coins").textContent = "+" + coins;
  const num = $("#rr-num"), start = performance.now();
  clearInterval(countTimer);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) num.textContent = String(dist);
  else countTimer = window.setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / 1300), e = 1 - Math.pow(1 - k, 3);
    num.textContent = String(Math.round(dist * e));
    if (k >= 1) { clearInterval(countTimer); sfx("coin"); }
  }, 30);
  game.celebrate();
  show("record");
}

function onOver(dist: number) {
  if (scene !== "play") return;
  const prev = save.best, rec = dist > prev;
  if (rec) { save.best = dist; store(); sfx("win"); setTimeout(() => showRecord(dist, prev, save.coins - (coinsAtStart ?? save.coins)), 300); return; }
  sfx("lose");
  $("#r-title").textContent = t("outOfLives");
  $("#r-sub").textContent = t("endless");
  const stars = $("#r-stars"); stars.className = "stars hearts"; stars.textContent = "♥♥♥";
  setStats([[dist, t("statDistance")], [save.best, t("statBest")], ["+" + (save.coins - (coinsAtStart ?? save.coins)), t("statCoins")]]);
  $("#r-note").textContent = t("toRecord", { n: prev - dist + 1 });
  const next = $("#b-next"); next.style.display = ""; next.textContent = t("playAgain");
  next.onclick = () => { sfx("tap"); startEndless(); };
  $("#b-again").textContent = t("characters");
  $("#b-again").onclick = () => { sfx("tap"); backToMenuScene(); show("shop"); };
  setTimeout(() => show("result"), 300);
}
function setStats(items: [string | number, string][]) {
  const box = $("#r-stats"); box.textContent = "";
  for (const [v, l] of items) { const d = document.createElement("div"), b = document.createElement("b"), s = document.createElement("span"); b.textContent = String(v); s.textContent = l; d.append(b, s); box.appendChild(d); }
}
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
let coinsAtStart: number | null = null;
function startLevel(i: number) { coinsAtStart = save.coins; play("level", i); }
function startEndless() { coinsAtStart = save.coins; runBest = save.best; recordShown = false; play("endless"); }
function backToMenuScene() { scene = "menu"; startDemo(); }

/* ---------- karakterler ---------- */
let shopSel: CharId = save.skin;
function renderShop() {
  coinsEverywhere();
  const grid = $("#ch-grid"); grid.textContent = "";
  CHARS.forEach((c) => {
    const own = save.owned.includes(c.id), sel = shopSel === c.id, [name] = CHAR_TEXT[lang()][c.id];
    const b = document.createElement("button"); b.className = "ch" + (sel ? " sel" : "");
    b.setAttribute("aria-label", name); b.setAttribute("aria-pressed", String(sel));
    const dot = document.createElement("span"); dot.className = "dot"; dot.style.background = RARITY_COLOR[c.rarity];
    const img = document.createElement("img"); img.src = charUrl(c.id); img.alt = "";
    const nm = document.createElement("div"); nm.className = "nm"; nm.textContent = name;
    const tag = document.createElement("div");
    tag.className = "tag" + (save.skin === c.id ? " on" : own ? " own" : "");
    tag.textContent = save.skin === c.id ? t("selected") : own ? t("owned") : t("price", { n: c.price });
    b.append(dot, img, nm, tag);
    b.onclick = () => { sfx("tap"); shopSel = c.id; renderShop(); };
    grid.appendChild(b);
  });
  const c = CHARS.find((x) => x.id === shopSel)!, [name, line] = CHAR_TEXT[lang()][c.id];
  const own = save.owned.includes(c.id), using = save.skin === c.id, afford = save.coins >= c.price;
  ($("#sc-img") as HTMLImageElement).src = charUrl(c.id);
  const r = $("#sc-rarity"); r.textContent = t(c.rarity); r.style.background = RARITY_COLOR[c.rarity];
  $("#sc-name").textContent = name; $("#sc-line").textContent = line;
  const btn = $("#sc-btn");
  btn.className = "btn sc-btn " + (using ? "ok" : own || afford ? "" : "off");
  btn.textContent = using ? t("inUse") : own ? t("use") : afford ? t("buyFor", { n: c.price }) : t("missing", { n: c.price - save.coins });
  btn.onclick = () => {
    if (using) return;
    if (own) { save.skin = c.id; sfx("tap"); }
    else if (afford) { save.coins -= c.price; save.owned.push(c.id); save.skin = c.id; sfx("buy"); }
    else return;
    store(); if (game) game.skin = save.skin; renderShop();
  };
  const lg = $("#legend"); lg.textContent = "";
  (["common", "rare", "epic", "legendary"] as const).forEach((k) => { const s = document.createElement("span"), i = document.createElement("i"); i.style.background = RARITY_COLOR[k]; s.append(i, t(k)); lg.appendChild(s); });
}

/* ---------- ayarlar ---------- */
function renderSettings() {
  document.querySelectorAll<HTMLButtonElement>("#lang-seg button").forEach((b) => b.classList.toggle("on", b.dataset.lang === save.lang));
  ($("#o-sfx") as HTMLInputElement).checked = save.sfx;
  ($("#o-music") as HTMLInputElement).checked = save.music;
  ($("#o-vib") as HTMLInputElement).checked = save.vibration;
  $("#version").textContent = `${t("appName")} · ${t("version", { v: VERSION })}`;
}
document.querySelectorAll<HTMLButtonElement>("#lang-seg button").forEach((b) => {
  b.onclick = async () => { sfx("tap"); save.lang = b.dataset.lang as LangSetting; store(); await setLanguage(save.lang); renderSettings(); };
});
($("#o-sfx") as HTMLInputElement).onchange = (e) => { save.sfx = (e.target as HTMLInputElement).checked; applyPrefs(); store(); sfx("tap"); };
($("#o-music") as HTMLInputElement).onchange = (e) => { save.music = (e.target as HTMLInputElement).checked; applyPrefs(); store(); music(save.music); };
($("#o-vib") as HTMLInputElement).onchange = (e) => { save.vibration = (e.target as HTMLInputElement).checked; applyPrefs(); store(); };

/* ---------- günlük ödül ---------- */
const dailyReady = () => save.daily.last !== todayKey();
function dailyAmount(streak: number) { return 10 + 5 * Math.min(streak - 1, 6); }
function openDaily() {
  const ready = dailyReady();
  if (ready) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    const streak = save.daily.last === todayKey(y) ? save.daily.streak + 1 : 1, amount = dailyAmount(streak);
    save.daily = { last: todayKey(), streak }; save.coins += amount; store(); sfx("buy");
    $("#d-amount").textContent = "+" + amount;
    $("#d-text").textContent = t("dailyDone");
  } else {
    $("#d-amount").textContent = "✓";
    $("#d-text").textContent = t("dailyWait");
  }
  $("#d-streak").textContent = t("dailyDay", { n: save.daily.streak });
  $("#b-daily-ok").textContent = t("gotIt");
  show("daily");
}

/* ---------- bildirim ---------- */
let tt = 0;
function toast(m: string) { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(tt); tt = window.setTimeout(() => e.classList.remove("on"), 1700); }

/* ---------- olaylar ---------- */
document.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => b.addEventListener("click", () => { sfx("tap"); show(b.dataset.go as ScreenId); }));
$("#b-endless").onclick = () => { sfx("tap"); startEndless(); };
$("#b-daily").onclick = () => openDaily();
$("#b-daily-ok").onclick = () => { sfx("tap"); show("menu"); };
$("#b-start").onclick = () => { sfx("tap"); startLevel(introLevel); };
$("#b-pause").onclick = () => { if (scene !== "play" || game.state === "win" || game.state === "over") return; sfx("tap"); paused = true; music(false); show("pause"); };
$("#b-resume").onclick = () => { sfx("tap"); paused = false; music(true, "game"); show(null); };
$("#b-restart").onclick = () => { sfx("tap"); game.mode === "level" ? startLevel(game.li) : startEndless(); };
$("#b-quit").onclick = () => { sfx("tap"); scene = "menu"; show("menu"); };
$("#b-menu").onclick = () => { sfx("tap"); scene = "menu"; show("menu"); };
$("#b-rec-again").onclick = () => { sfx("tap"); startEndless(); };
$("#b-rec-shop").onclick = () => { sfx("tap"); backToMenuScene(); show("shop"); };
$("#b-rec-menu").onclick = () => { sfx("tap"); scene = "menu"; show("menu"); };
$("#b-howto").onclick = () => { sfx("tap"); show("howto"); };
$("#b-howto-ok").onclick = () => { sfx("tap"); save.tutorialDone = true; store(); show(scene === "play" ? null : "menu"); };

cv.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (scene !== "play" || paused || current !== null) return;
  game.tap(e.clientX);
  $("#hint").classList.remove("on");
});
addEventListener("keydown", (e) => {
  if (scene !== "play" || paused || current !== null) return;
  const map: Record<string, number> = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, "1": 0, "2": 1, "3": 2, "4": 3 };
  let c = map[e.key]; if (c === undefined) return;
  const nr = game.rows[game.pr + 1]; if (nr && nr.type === "box" && nr.cols === 4 && e.key === "ArrowRight") c = 3;
  game.key(c);
});
// İlk dokunuşta ses motorunu başlat (iOS kuralı)
addEventListener("pointerdown", () => music(true), { once: true });

/* ---------- ölçek ve döngü ---------- */
function resize() {
  const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  game?.resize(W, H);
}
addEventListener("resize", resize);

let last = performance.now();
function loop(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (game) {
    game.update(dt, paused);
    game.draw();
    if (scene === "play" && game.L.time) {
      $("#t-fill").style.width = (game.left / game.L.time) * 100 + "%";
      $("#t-left").textContent = t("secs", { n: Math.ceil(game.left) });
    }
    if (game.demo && game.pr > 40) startDemo();
  }
  requestAnimationFrame(loop);
}

/* ---------- başlangıç ---------- */
async function boot() {
  resize(); applyPrefs(); preloadChars();
  document.querySelectorAll<HTMLImageElement>(".coin-img").forEach((i) => (i.src = COIN_URL));
  await setLanguage(save.lang);
  startDemo(); show("menu"); requestAnimationFrame(loop);
  // Kalıcı depodaki kayıt daha yeniyse onu kullan
  const restored = await restoreSave(save);
  if (JSON.stringify(restored) !== JSON.stringify(save)) {
    save = { ...defaultSave(), ...restored }; applyPrefs(); shopSel = save.skin; game.skin = save.skin;
    await setLanguage(save.lang); if (current === "menu") renderMenu();
  }
  if (!save.tutorialDone) show("howto");
}
boot();
