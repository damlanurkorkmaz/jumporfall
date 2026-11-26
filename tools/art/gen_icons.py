"""Uygulama simgeleri ve açılış ekranları: gün batımı gökyüzünde karton kutudan bakan Pofuduk.
PWA, Android ve iOS için üretir.

Kullanım: python3 tools/art/gen_icons.py   (rsvg-convert ve ImageMagick gerekir)
Pofuduk ve karton kutu, src/chars.ts içindeki "pofuduk" ve "kutukedi" çizimlerinden birleştirilir
(profil resmindeki A seçeneğiyle aynı).
"""
import os, re, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))

src = open(os.path.join(ROOT, "src", "chars.ts"), encoding="utf-8").read()
body = json.loads("{" + re.search(r"const BODY: Record<CharId, string> = \{(.*?)\n\};", src, re.S).group(1) + "}")
# Pofuduk (ayakları kutunun içinde kaldığı için çizilmez), küçültülüp yukarı alınır;
# önüne Kutu Kedi çiziminin kutusu ve pembe patiler gelir.
POF = re.sub(r'<ellipse cx="(45|75)" cy="103"[^>]*/?>(</ellipse>)?', "", body["pofuduk"])
box = body["kutukedi"]
BOX = box[box.index('<rect x="22" y="68"'):].replace('fill="#ffb067"', 'fill="#ff6b6b"')
if BOX.endswith("</g>"): BOX = BOX[:-4]
HERO = f'<g transform="translate(60 52) scale(0.78) translate(-60 -60)">{POF}</g>{BOX}'


BG = "#13294B"
SKY = ('<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">'
       '<stop offset="0" stop-color="#2a3f7a"/><stop offset="0.55" stop-color="#ff9e6e"/><stop offset="1" stop-color="#8a3f7a"/></linearGradient>'
       '<radialGradient id="s" cx="0.72" cy="0.5" r="0.45"><stop offset="0" stop-color="#ffe6aa"/><stop offset="1" stop-color="#ffe6aa" stop-opacity="0"/></radialGradient></defs>'
       '<rect width="512" height="512" fill="url(#g)"/><rect width="512" height="512" fill="url(#s)"/>')
INNER = (f'<g stroke="#2b1a10" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">'
         f'<svg x="-46" y="-14" width="604" height="604" viewBox="0 0 120 120">'
         f'<ellipse cx="60" cy="111" rx="34" ry="5" fill="#000" opacity="0.25" stroke="none"/>{HERO}</svg></g>')

def svg(body, rx=0, sky=True):
    clip = f'<clipPath id="r"><rect width="512" height="512" rx="{rx}"/></clipPath>' if rx else ""
    inner = (SKY if sky else "") + body
    if rx: inner = f'<defs>{clip}</defs><g clip-path="url(#r)">{inner}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">{inner}</svg>'

def png(svg_text, out, size, flatten=None):
    tmp = "/tmp/_icon.svg"
    open(tmp, "w").write(svg_text)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cmd = ["rsvg-convert", "-w", str(size), "-h", str(size), tmp, "-o", out]
    if flatten: cmd[1:1] = ["-b", flatten]
    subprocess.run(cmd, check=True)
    if flatten: subprocess.run(["convert", out, "-alpha", "off", out], check=True)

full = svg(INNER)
pub = os.path.join(ROOT, "public")
os.makedirs(pub, exist_ok=True)
open(os.path.join(pub, "icon.svg"), "w").write(svg(INNER, rx=112))
png(full, os.path.join(pub, "icon-192.png"), 192)
png(full, os.path.join(pub, "icon-512.png"), 512)

# Android: klasik ve yuvarlak simge + uyarlanabilir simgenin ön/arka katmanı
res = os.path.join(ROOT, "android", "app", "src", "main", "res")
if os.path.isdir(res):
    fg = f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><g transform="translate(97 97) scale(0.62)">{INNER}</g></svg>'
    for d, s in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        png(svg(INNER, rx=96), f"{res}/mipmap-{d}/ic_launcher.png", s)
        png(svg(INNER, rx=256), f"{res}/mipmap-{d}/ic_launcher_round.png", s)
        png(fg, f"{res}/mipmap-{d}/ic_launcher_foreground.png", s * 108 // 48)
    bgx = os.path.join(res, "values", "ic_launcher_background.xml")
    open(bgx, "w").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FF9E6E</color>\n</resources>\n')

# iOS: 1024, köşesiz ve şeffaflıksız
ios = os.path.join(ROOT, "ios", "App", "App", "Assets.xcassets", "AppIcon.appiconset", "AppIcon-512@2x.png")
if os.path.isdir(os.path.dirname(ios)):
    png(full, ios, 1024, flatten=BG)

# Açılış ekranı: lacivert zeminde ortada yuvarlak köşeli simge
def splash(out, w, h, k=0.30):
    icon = min(w, h) * k
    x, y = (w - icon) / 2, (h - icon) / 2
    body = (f'<rect width="{w}" height="{h}" fill="{BG}"/>'
            f'<svg x="{x:.1f}" y="{y:.1f}" width="{icon:.1f}" height="{icon:.1f}" viewBox="0 0 512 512">'
            f'<defs><clipPath id="rr"><rect width="512" height="512" rx="112"/></clipPath></defs>'
            f'<g clip-path="url(#rr)">{SKY}{INNER}</g></svg>')
    tmp = "/tmp/_splash.svg"
    open(tmp, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>')
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h), tmp, "-o", out], check=True)
    subprocess.run(["convert", out, "-alpha", "off", out], check=True)

sp = os.path.join(ROOT, "ios", "App", "App", "Assets.xcassets", "Splash.imageset")
if os.path.isdir(sp):
    for f in sorted(os.listdir(sp)):
        if f.endswith(".png"): splash(os.path.join(sp, f), 2732, 2732, 0.16)
if os.path.isdir(res):
    for d in sorted(os.listdir(res)):
        f = os.path.join(res, d, "splash.png")
        if d.startswith("drawable") and os.path.isfile(f):
            w, h = map(int, subprocess.run(["identify", "-format", "%w %h", f], capture_output=True, text=True, check=True).stdout.split())
            splash(f, w, h)
print("simgeler ve açılış ekranları hazır")
