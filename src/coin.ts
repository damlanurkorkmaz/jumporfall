/** Altın çizimi (tasarımdaki Coin bileşeni): kenarı, kabartma halkası, yıldızı ve parlaması olan altın para. */
const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 40 40">' +
  '<defs><linearGradient id="f" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="#fff4b0"/><stop offset="0.35" stop-color="#ffd84a"/><stop offset="0.75" stop-color="#f5b311"/><stop offset="1" stop-color="#e09a00"/></linearGradient>' +
  '<linearGradient id="i" x1="0.8" y1="1" x2="0.2" y2="0"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#f0a800"/></linearGradient></defs>' +
  '<circle cx="20" cy="21.6" r="17.6" fill="#9a5f00"/>' +
  '<circle cx="20" cy="19.4" r="17.6" fill="url(#f)" stroke="#b87400" stroke-width="1.4"/>' +
  '<circle cx="20" cy="19.4" r="12.6" fill="url(#i)" stroke="#c98500" stroke-width="1.6"/>' +
  '<circle cx="20" cy="19.4" r="11.2" fill="none" stroke="#fff3b8" stroke-width="0.9" opacity="0.8"/>' +
  '<path d="M20 11.6 l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" fill="#fff0a0" stroke="#c98500" stroke-width="1.2" stroke-linejoin="round"/>' +
  '<path d="M8.5 13.5 A13 13 0 0 1 17 6.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>' +
  '<circle cx="31.5" cy="8.5" r="1.4" fill="#fff"/><path d="M31.5 5.6 v5.8 M28.6 8.5 h5.8" stroke="#fff" stroke-width="0.9" stroke-linecap="round"/>' +
  "</svg>";

export const COIN_URL = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(SVG);

let img: HTMLImageElement | null = null;
/** Oyun içinde kutuların üstünde dönen altın için önbelleğe alınmış görsel. */
export function coinImage(): HTMLImageElement {
  if (!img) { img = new Image(); img.src = COIN_URL; }
  return img;
}
