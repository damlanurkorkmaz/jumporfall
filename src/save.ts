import { Preferences } from "@capacitor/preferences";
import type { LangSetting } from "./i18n";
import type { CharId } from "./chars";

export interface SaveData {
  v: 1;
  coins: number;
  skin: CharId;
  owned: CharId[];
  unlocked: number; // açık olan bölüm sayısı
  stars: Record<number, number>; // bölüm sırası → en iyi yıldız
  best: number; // sonsuz mod en iyi mesafe
  lang: LangSetting;
  sfx: boolean;
  music: boolean;
  vibration: boolean;
  tutorialDone: boolean;
  daily: { last: string; streak: number }; // last: YYYY-MM-DD (yerel)
}

const KEY = "jump-or-fall-save-v1";

export function defaultSave(): SaveData {
  return {
    v: 1, coins: 0, skin: "pofuduk", owned: ["pofuduk", "nane"], unlocked: 1, stars: {}, best: 0,
    lang: "auto", sfx: true, music: true, vibration: true, tutorialDone: false, daily: { last: "", streak: 0 },
  };
}

function parse(raw: string | null): SaveData {
  const d = defaultSave();
  if (!raw) return d;
  try {
    const o = JSON.parse(raw);
    if (o && typeof o === "object") {
      return { ...d, ...o, daily: { ...d.daily, ...(o.daily || {}) }, stars: { ...(o.stars || {}) }, owned: Array.isArray(o.owned) ? o.owned : d.owned };
    }
  } catch { /* bozuk kayıt: varsayılana dön */ }
  return d;
}

/** Hızlı ilk açılış için tarayıcı hafızasındaki kopya. */
export function loadSave(): SaveData {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* depolama kapalı olabilir */ }
  return parse(raw);
}

/** Asıl kayıt uygulamanın kalıcı depolamasında (iOS UserDefaults, Android SharedPreferences). */
export async function restoreSave(fallback: SaveData): Promise<SaveData> {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) return parse(value);
  } catch { /* tarayıcıda Preferences yoksa localStorage yeter */ }
  return fallback;
}

export function persist(s: SaveData): void {
  const raw = JSON.stringify(s);
  try { localStorage.setItem(KEY, raw); } catch { /* yoksay */ }
  Preferences.set({ key: KEY, value: raw }).catch(() => { /* yoksay */ });
}

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
