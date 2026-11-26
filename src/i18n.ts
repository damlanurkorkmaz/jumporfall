/**
 * Dil desteği: Türkçe ve İngilizce.
 * "auto" seçiliyken cihaz dili Türkçe ise Türkçe, değilse İngilizce açılır.
 * Yeni bir dil eklemek için DICT'e aynı anahtarlarla yeni bir sözlük ekle ve Lang tipine kodunu yaz.
 */
import { Capacitor } from "@capacitor/core";
import { Device } from "@capacitor/device";

export type Lang = "tr" | "en";
export type LangSetting = "auto" | Lang;

const tr = {
  appName: "Zıpla ya da Düş",
  tagline: "Doğru kutuya zıpla. Yanlışı çöker — ama çöken kutular yerinde kalır.",
  levels: "Bölümler",
  endless: "Sonsuz Mod",
  characters: "Karakterler",
  daily: "Günlük ödül",
  bestEndless: "Sonsuz modda en iyi mesafe: {n}",
  levelsSub: "Her bölüm yeni bir kural getirir · {s}/{t} ★",
  levelN: "{n}. bölüm",
  start: "Başla",
  back: "Geri",
  next: "Sonraki bölüm",
  again: "Tekrar",
  menu: "Menü",
  playAgain: "Tekrar oyna",
  rows: "{n} sıra",
  boxes: "{n} kutu",
  modMove: "Kayan",
  modTime: "{n} sn",
  modFog: "Sis",
  modQuake: "Deprem",
  modBait: "Yem altın",
  starRule: "★★★ {a} düşüş · ★★ {b} düşüş",
  falls: "Düşüş: {n}",
  rowOf: "Sıra: {a}/{b}",
  distance: "Mesafe: {n}",
  tapHint: "Bir sonraki sıradaki kutuya dokun",
  checkpoint: "Kontrol noktası!",
  checkpointHeart: "Kontrol noktası! +1 can",
  quake: "Deprem! {n}. sıra karıştı",
  timeUp: "Süre doldu! Kutular yeniden karıldı",
  secs: "{n} sn",
  congrats: "Tebrikler!",
  statFalls: "düşüş",
  statCoins: "altın",
  statTime: "süre",
  outOfLives: "Canın bitti!",
  statDistance: "mesafe",
  statBest: "en iyi",
  toRecord: "Rekora {n} sıra kaldı!",
  newRecord: "Yeni rekor!",
  paused: "Duraklatıldı",
  resume: "Devam et",
  restart: "Baştan başla",
  quit: "Menüye dön",
  inUse: "Kullanılıyor",
  use: "Kullan",
  buyFor: "{n} altına al",
  missing: "{n} altın eksik",
  selected: "Seçili",
  owned: "Seç",
  price: "{n} altın",
  common: "Sıradan",
  rare: "Nadir",
  epic: "Destansı",
  legendary: "Efsanevi",
  shopFoot: "Altınları kutulardan topla, günlük ödülden kazan.",
  settings: "Ayarlar",
  language: "Dil / Language",
  auto: "Otomatik",
  autoNote: "Otomatik: telefon Türkçe ise Türkçe, değilse English açılır.",
  sfx: "Ses efektleri",
  music: "Müzik",
  vibration: "Titreşim",
  howto: "Nasıl oynanır?",
  privacy: "Gizlilik politikası",
  version: "Sürüm {v}",
  dailyTitle: "Günlük ödül",
  dailyDay: "{n}. gün serisi",
  dailyGot: "+{n} altın kazandın!",
  dailyClaim: "Al",
  dailyDone: "Yarın yine gel, seri büyüdükçe ödül artar.",
  dailyWait: "Bugünkü ödülü aldın. Yarın yine gel!",
  howtoTitle: "Nasıl oynanır?",
  howto1: "Her sırada yalnızca bir kutu sağlam. Bir sonraki sıradaki kutulardan birine dokun.",
  howto2: "Yanlış kutu çöker, sen de başa dönersin. Çöken kutular yerinde kalır, bastığın sağlam kutular yeşil kurdeleyle paketlenir.",
  howto3: "Kutuların üstündeki altınları topla, yeni karakterler aç. Her bölüm yeni bir kural getirir.",
  gotIt: "Anladım",
  locked: "Kilitli",
  starsShort: "Yıldız",
  bestShort: "En iyi",
  recordRows: "{a} → {b} sıra",
  rowsReached: "sıra ilerledin",
  plusRows: "+{n} sıra!",
} as const;

export type Key = keyof typeof tr;

const en: Record<Key, string> = {
  appName: "Jump or Fall",
  tagline: "Jump on the right box. The wrong one breaks — but broken boxes stay put.",
  levels: "Levels",
  endless: "Endless",
  characters: "Characters",
  daily: "Daily gift",
  bestEndless: "Best endless distance: {n}",
  levelsSub: "Every level adds a new rule · {s}/{t} ★",
  levelN: "Level {n}",
  start: "Start",
  back: "Back",
  next: "Next level",
  again: "Retry",
  menu: "Menu",
  playAgain: "Play again",
  rows: "{n} rows",
  boxes: "{n} boxes",
  modMove: "Sliding",
  modTime: "{n} s",
  modFog: "Fog",
  modQuake: "Quake",
  modBait: "Bait coins",
  starRule: "★★★ {a} falls · ★★ {b} falls",
  falls: "Falls: {n}",
  rowOf: "Row: {a}/{b}",
  distance: "Distance: {n}",
  tapHint: "Tap a box in the next row",
  checkpoint: "Checkpoint!",
  checkpointHeart: "Checkpoint! +1 life",
  quake: "Quake! Row {n} reshuffled",
  timeUp: "Time's up! The boxes were reshuffled",
  secs: "{n} s",
  congrats: "Well done!",
  statFalls: "falls",
  statCoins: "coins",
  statTime: "time",
  outOfLives: "Out of lives!",
  statDistance: "distance",
  statBest: "best",
  toRecord: "{n} rows to beat your record!",
  newRecord: "New record!",
  paused: "Paused",
  resume: "Resume",
  restart: "Restart",
  quit: "Quit to menu",
  inUse: "Equipped",
  use: "Equip",
  buyFor: "Buy for {n}",
  missing: "{n} more coins",
  selected: "Selected",
  owned: "Select",
  price: "{n} coins",
  common: "Common",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
  shopFoot: "Collect coins on boxes and from the daily gift.",
  settings: "Settings",
  language: "Dil / Language",
  auto: "Auto",
  autoNote: "Auto: Turkish if your phone is in Turkish, otherwise English.",
  sfx: "Sound effects",
  music: "Music",
  vibration: "Vibration",
  howto: "How to play",
  privacy: "Privacy policy",
  version: "Version {v}",
  dailyTitle: "Daily gift",
  dailyDay: "Day {n} streak",
  dailyGot: "You got +{n} coins!",
  dailyClaim: "Claim",
  dailyDone: "Come back tomorrow — the gift grows with your streak.",
  dailyWait: "You already claimed today's gift. Come back tomorrow!",
  howtoTitle: "How to play",
  howto1: "Only one box in each row is solid. Tap one of the boxes in the next row.",
  howto2: "A wrong box caves in and you go back to the start. Broken boxes stay put, and solid boxes you landed on get wrapped with a green ribbon.",
  howto3: "Collect the coins on the boxes to unlock new characters. Every level adds a new rule.",
  gotIt: "Got it",
  locked: "Locked",
  starsShort: "Stars",
  bestShort: "Best",
  recordRows: "{a} → {b} rows",
  rowsReached: "rows reached",
  plusRows: "+{n} rows!",
};

/** Bölüm adları ve açıklamaları */
export const LEVEL_TEXT: Record<Lang, [string, string][]> = {
  tr: [
    ["İlk Adım", "Her sırada tek bir sağlam kutu var. Yanlış kutu çöker, sen de başa dönersin."],
    ["Isınma", "Çöken kutular yerinde kalır, bastığın sağlam kutular kurdeleyle paketlenir. Hafızanı kullan!"],
    ["Dört Yol", "Artık her sırada 4 kutu var. Şansın azaldı, dikkatin artmalı."],
    ["Yem Altınlar", "Altınlar her kutunun üstünde olabilir — çürük olanlarda bile. Açgözlü olma!"],
    ["Kayan Sıralar", "Sıralar sağa sola kayıyor. Doğru anda dokun."],
    ["Saat İşliyor", "40 saniyen var. Süre biterse bütün kutular yeniden karılır."],
    ["Sis", "Çöken kutular ve kurdeleler 2 düşüşten sonra sisin içinde kaybolur. Aklında tut."],
    ["Deprem", "Her düşüşünde rastgele bir sıra sarsılır ve yeniden karışır."],
    ["Usta", "4 kutu, kayan sıralar ve sis bir arada."],
    ["Final", "Hepsinin sınavı: 80 saniye, depremler ve 4 yol."],
  ],
  en: [
    ["First Step", "Only one box in each row is solid. The wrong box breaks and you start over."],
    ["Warm-up", "Broken boxes stay put and solid ones get a green ribbon. Use your memory!"],
    ["Four Ways", "Now every row has 4 boxes. Less luck, more focus."],
    ["Bait Coins", "Coins can sit on any box — even the rotten ones. Don't be greedy!"],
    ["Sliding Rows", "Rows slide left and right. Tap at the right moment."],
    ["Ticking Clock", "You have 40 seconds. When time runs out, every box is reshuffled."],
    ["Fog", "Broken boxes and ribbons fade into the fog after 2 falls. Keep them in mind."],
    ["Quake", "Every time you fall, a random row shakes and reshuffles."],
    ["Master", "4 boxes, sliding rows and fog together."],
    ["Finale", "The ultimate test: 80 seconds, quakes and 4 ways."],
  ],
};

/** Karakter adları ve kısa tanıtım cümleleri */
export const CHAR_TEXT: Record<Lang, Record<string, [string, string]>> = {
  tr: {
    pofuduk: ["Pofuduk", "Her kutuya güvenir. Bazen fazla."],
    nane: ["Nane", "Gölden kaçtı, kutulara alıştı."],
    limon: ["Limon", "Yumurtadan yeni çıktı, korku nedir bilmez."],
    pengu: ["Pengu", "Buzda kayar, kutuda asla."],
    gece: ["Gece", "Karanlıkta zıplar, iz bırakmaz."],
    kaktus: ["Kaktüs", "Lütfen sarılmayın."],
    robo: ["Robo", "Doğru kutuyu hesaplar… çoğu zaman."],
    kral: ["Kral Kuzu", "Taç düşerse krallık biter."],
    kutukedi: ["Kutu Kedi", "Kutuyu sevdi, bir daha çıkmadı."],
  },
  en: {
    pofuduk: ["Fluffy", "Trusts every box. Sometimes too much."],
    nane: ["Mint", "Left the pond, got used to boxes."],
    limon: ["Lemon", "Just hatched, knows no fear."],
    pengu: ["Pengu", "Slides on ice, never on boxes."],
    gece: ["Shadow", "Jumps in the dark, leaves no trace."],
    kaktus: ["Cactus", "Please, no hugs."],
    robo: ["Robo", "Calculates the right box… most of the time."],
    kral: ["King Lamb", "If the crown falls, the kingdom ends."],
    kutukedi: ["Box Cat", "Loved the box, never came out."],
  },
};

const DICT: Record<Lang, Record<Key, string>> = { tr, en };

let current: Lang = "en";
export const lang = () => current;

/** Cihaz dilini bulur: yerelde Capacitor Device, tarayıcıda navigator.language. */
export async function deviceLang(): Promise<Lang> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Device.getLanguageCode();
      return value.toLowerCase().startsWith("tr") ? "tr" : "en";
    }
  } catch { /* tarayıcıya düş */ }
  const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"]);
  return list[0].toLowerCase().startsWith("tr") ? "tr" : "en";
}

export async function setLanguage(setting: LangSetting): Promise<Lang> {
  current = setting === "auto" ? await deviceLang() : setting;
  document.documentElement.lang = current;
  document.title = DICT[current].appName;
  applyI18n();
  return current;
}

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  let s = DICT[current][key] ?? DICT.en[key] ?? key;
  for (const k in vars) s = s.split("{" + k + "}").join(String(vars[k]));
  return s;
}

/** data-i18n="anahtar" taşıyan her öğenin metnini, data-i18n-aria taşıyanların aria-label'ını günceller. */
export function applyI18n(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n as Key); });
  root.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria as Key)); });
}
