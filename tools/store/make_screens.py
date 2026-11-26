"""App Store vitrin görselleri (1320×2868, iPhone 6.9"): yeşil kurdele üstünde başlık + telefon çerçevesi.

Kullanım:
  python3 tools/store/make_screens.py <ekran_klasörü> <çıktı_klasörü>
Ekran klasöründe tr_1..tr_5 ve en_1..en_5 adlı PNG ekran görüntüleri (1179×2556) olmalı.
Gerekenler: Python 3, playwright (chromium), Pillow; yazı tipi node_modules/@fontsource/baloo-2'den okunur.
"""
import os, sys, base64, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
FONTS = ROOT / "node_modules/@fontsource/baloo-2/files"
W, H = 1320, 2868

SLIDES = {
  "tr": [
    ("Doğru kutuya zıpla!", "Yanlışı çöker, sen başa dönersin.", ["noads", "offline"]),
    ("Yanlış kutu çöker!", "Çöken koliler yerinde kalır, yolu sen bulursun.", []),
    ("Doğru kutu paketlenir", "Yeşil kurdeleleri takip et, bitişe ulaş.", []),
    ("9 sevimli karakter", "Altın topla, hepsini aç.", []),
    ("Reklamsız ve internetsiz", "Uçakta, metroda, her yerde oyna. Türkçe ve İngilizce.", ["noads", "offline"]),
  ],
  "en": [
    ("Jump on the right box!", "Pick wrong and you're back to the start.", ["noads", "offline"]),
    ("Wrong box? It caves in!", "Broken boxes stay put. Find your way.", []),
    ("Right box gets wrapped", "Follow the green ribbons to the finish.", []),
    ("9 cute characters", "Collect coins and unlock them all.", []),
    ("No ads, no internet", "Play on a plane, on the subway, anywhere. English and Turkish.", ["noads", "offline"]),
  ],
}
BADGE = {
  "tr": {"noads": "Reklamsız", "offline": "İnternetsiz oynanır"},
  "en": {"noads": "No ads", "offline": "Plays offline"},
}
ICON = {
  "noads": '<svg width="66" height="66" viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="11" width="38" height="26" rx="7" fill="none" stroke="#2b1a10" stroke-width="4"/><text x="24" y="30.5" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="15" fill="#2b1a10">AD</text><line x1="8" y1="42" x2="40" y2="6" stroke="#e5484d" stroke-width="5" stroke-linecap="round"/></svg>',
  "offline": '<svg width="66" height="66" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#2b1a10" stroke-width="4" stroke-linecap="round"><path d="M6 18a26 26 0 0 1 36 0M12 25a17 17 0 0 1 24 0M18 32a8 8 0 0 1 12 0"/><circle cx="24" cy="39" r="2.5" fill="#2b1a10"/><line x1="8" y1="42" x2="40" y2="6" stroke="#e5484d" stroke-width="5"/></svg>',
}
BOW = '''<svg width="210" height="160" viewBox="0 0 120 92" aria-hidden="true" stroke="#14492f" stroke-width="3.5" stroke-linejoin="round">
<path d="M60 46 L40 88 L50 80 L56 90 Z" fill="#2a8a5f"/><path d="M60 46 L80 88 L70 80 L64 90 Z" fill="#2a8a5f"/>
<ellipse cx="34" cy="30" rx="30" ry="19" transform="rotate(-24 34 30)" fill="#3fb27f"/><ellipse cx="86" cy="30" rx="30" ry="19" transform="rotate(24 86 30)" fill="#3fb27f"/>
<ellipse cx="36" cy="31" rx="13" ry="7" transform="rotate(-24 36 31)" fill="#2a8a5f" stroke="none"/><ellipse cx="84" cy="31" rx="13" ry="7" transform="rotate(24 84 31)" fill="#2a8a5f" stroke="none"/>
<circle cx="60" cy="42" r="13" fill="#4fd093"/><circle cx="56" cy="38" r="4" fill="#fff" opacity=".8" stroke="none"/></svg>'''

def b64(p): return base64.b64encode(open(p, "rb").read()).decode()

def page(lang, head, sub, badges, shot):
    font = "".join(
        f'@font-face{{font-family:"Baloo 2";font-weight:{w};src:url(data:font/woff2;base64,{b64(FONTS/f"baloo-2-{s}-{w}-normal.woff2")}) format("woff2");unicode-range:{r}}}'
        for w in (700, 800) for s, r in (("latin", "U+0000-00FF,U+2000-206F"), ("latin-ext", "U+0100-024F,U+1E00-1EFF")))
    bl = "".join(f'<span class="badge">{ICON[b]}{BADGE[lang][b]}</span>' for b in badges)
    stars = "".join(f'<i style="left:{(i*137)%1300}px;top:{(i*71)%700}px;opacity:{.3+(i%5)/8}"></i>' for i in range(34))
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>{font}
*{{box-sizing:border-box;margin:0}}
body{{width:{W}px;height:{H}px;overflow:hidden;font-family:"Baloo 2",sans-serif;color:#fff;
 background:radial-gradient(900px 700px at 78% 30%,rgba(255,190,120,.45),transparent 70%),linear-gradient(180deg,#13294b 0%,#3a3f80 34%,#8a3f7a 66%,#2a1640 100%);
 display:flex;flex-direction:column;align-items:center;position:relative}}
.stars i{{position:absolute;width:6px;height:6px;border-radius:50%;background:#fff}}
.ribbon{{position:relative;margin-top:230px;flex:none;width:1180px;padding:44px 90px 50px;text-align:center;transform:rotate(-2deg);
 background:linear-gradient(180deg,#4fd093 0%,#3fb27f 42%,#2a9a62 100%);box-shadow:0 14px 0 #1f6b45,0 30px 50px rgba(0,0,0,.35)}}
.ribbon::before,.ribbon::after{{content:"";position:absolute;top:34px;width:150px;height:100%;background:#24855a;z-index:-1}}
.ribbon::before{{left:-96px;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,30% 50%)}}
.ribbon::after{{right:-96px;clip-path:polygon(0 0,100% 0,70% 50%,100% 100%,0 100%)}}
.ribbon h1{{font-size:{104 if len(head) < 22 else 92}px;line-height:1.02;font-weight:800;text-shadow:0 6px 0 #1f6b45;text-wrap:balance}}
.bow{{position:absolute;left:-40px;top:-104px;transform:rotate(-8deg)}}
.sub{{flex:none;margin-top:64px;max-width:1080px;text-align:center;font-size:58px;line-height:1.18;font-weight:700;color:#ffe9cf;text-shadow:0 3px 10px rgba(0,0,0,.45);text-wrap:balance}}
.badges{{flex:none;display:flex;gap:26px;margin-top:40px}}
.badge{{display:flex;align-items:center;gap:16px;height:112px;padding:0 40px 0 28px;border-radius:60px;background:#fff6e8;color:#2b1a10;font-size:50px;font-weight:800;box-shadow:0 9px 0 #c4b293}}
.wrap{{flex:1;min-height:0;width:100%;display:flex;justify-content:center;padding:56px 0 70px}}
.phone{{height:100%;max-height:2090px;padding:22px;border-radius:128px;background:#0d0d14;box-shadow:0 0 0 6px #2c2c38,0 50px 90px rgba(0,0,0,.5)}}
.screen{{position:relative;height:100%;border-radius:106px;overflow:hidden;aspect-ratio:1179/2556}}
.screen img{{width:100%;height:100%;display:block}}
.island{{position:absolute;top:26px;left:50%;transform:translateX(-50%);width:270px;height:80px;border-radius:40px;background:#000}}
</style></head><body><div class="stars">{stars}</div>
<div class="ribbon"><div class="bow">{BOW}</div><h1>{head}</h1></div>
<div class="sub">{sub}</div><div class="badges">{bl}</div>
<div class="wrap"><div class="phone"><div class="screen"><img src="data:image/png;base64,{b64(shot)}"><div class="island"></div></div></div></div>
</body></html>'''

def main(src, out):
    os.makedirs(out, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        for lang, slides in SLIDES.items():
            for i, (head, sub, badges) in enumerate(slides, 1):
                shot = next(pathlib.Path(src).glob(f"{lang}_{i}*.png"))
                pg.set_content(page(lang, head, sub, badges, shot)); pg.wait_for_timeout(300)
                dst = os.path.join(out, f"{lang}_{i:02d}.png")
                pg.screenshot(path=dst)
                Image.open(dst).convert("RGB").save(dst)  # App Store: şeffaflıksız
                print(dst)
        b.close()

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
