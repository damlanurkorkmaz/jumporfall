# Jump or Fall · Zıpla ya da Düş

Her sırada üç kutu var, yalnızca biri sağlam. Doğru kutuya zıplarsan bir sonraki sıraya geçersin; yanlış kutu çöker ve başa dönersin. Yanlış koli içe doğru çöker, sağlam koli yeşil kurdeleyle paketlenir; çöken ve paketlenen kutular yerinde kalır: her denemede yolu biraz daha hatırlarsın.

![Uygulama simgesi](public/icon-192.png)

## Mağaza adları

| Mağaza dili | Ad (30 karakter sınırı) | Alt başlık |
|---|---|---|
| English (birincil) | Jump or Fall: Box Memory Game | Guess, jump, remember the path |
| Türkçe | Zıpla ya da Düş: Kutu Oyunu | Tahmin et, zıpla, yolu hatırla |

Telefonun ana ekranındaki ad: iOS'ta **Jump or Fall**; Android'de cihaz Türkçe ise **Zıpla ya da Düş**, değilse **Jump or Fall** (`android/app/src/main/res/values-tr/strings.xml`).

## Dil desteği (TR / EN)

- Oyun ilk açılışta **cihaz dilini** okur: Türkçe ise Türkçe, değilse İngilizce açılır. Yerel uygulamada `@capacitor/device`, tarayıcıda `navigator.language` kullanılır.
- Oyuncu **Ayarlar › Dil / Language** bölümünden *Otomatik / Türkçe / English* seçebilir; seçim kaydedilir.
- Bütün metinler `src/i18n.ts` içindedir: arayüz metinleri (`tr` / `en` sözlükleri), bölüm adları (`LEVEL_TEXT`) ve karakter adları (`CHAR_TEXT`). HTML'de sabit metinler `data-i18n="anahtar"` ile bağlanır.
- **Yeni metin eklerken** anahtarı hem `tr` hem `en` sözlüğüne yaz (TypeScript, `en` sözlüğünde eksik anahtar olursa derlemeyi durdurur).
- **Yeni dil eklemek için:** `Lang` tipine dil kodunu ekle, `DICT`, `LEVEL_TEXT` ve `CHAR_TEXT`'e o dilin sözlüğünü yaz, `deviceLang()` içinde kodu tanıt, ayarlardaki dil düğmelerine bir düğme ekle; iOS için `ios/App/App/Info.plist` içindeki `CFBundleLocalizations` listesine dil kodunu ekle.

## Nasıl oynanır

1. Bir sonraki sıradaki kutulardan birine dokun.
2. Sağlam kutu: ilerlersin, kutu yeşil kurdele ve fiyonkla paketlenir. Çürük kutu: kenarları içe göçer, kapakları içeri katlanır, dibi yırtılır ve başa dönersin; çöken koli yerinde kalır.
3. Kutuların üstündeki altınları topla, karakter aç.

### Bölümler

| # | Bölüm | Kural |
|---|---|---|
| 1 | İlk Adım | 5 sıra, 3 kutu |
| 2 | Isınma | 7 sıra |
| 3 | Dört Yol | Her sırada 4 kutu |
| 4 | Yem Altınlar | Altınlar çürük kutularda da çıkar; alırsın ama düşersin |
| 5 | Kayan Sıralar | Sıralar sağa sola kayar |
| 6 | Saat İşliyor | 40 saniye; süre biterse kutular yeniden karılır |
| 7 | Sis | Çöken kutular ve kurdeleler 2 düşüşten sonra kaybolur |
| 8 | Deprem | Her düşüşte bir sıra yeniden karışır |
| 9 | Usta | 4 kutu + kayan sıralar + sis |
| 10 | Final | 80 saniye + deprem + 4 kutu |

Yıldızlar düşüş sayısına göre verilir (bölüm tanıtımında yazar). **Sonsuz Mod:** 3 can, her 12 sırada kontrol noktası (+1 can), ilerledikçe 4 kutulu ve kayan sıralar gelir; en iyi mesafe kaydedilir ve ana menüde Sonsuz Mod düğmesinde görünür. Oyun sırasında eski rekor geçildiği an oyunu durdurmadan 2 saniyelik bir "Yeni rekor!" kutlaması çıkar; oyun rekorla biterse dönen ışıklar, kupa ve sayarak yükselen skorla özel bir rekor ekranı açılır.

### Karakterler

9 karakter, 4 nadirlik: Pofuduk, Nane (başlangıç), Limon 45, Pengu 60, Gece 80, Kaktüs 100, Robo 150, Kral Kuzu 200, Kutu Kedi 350 altın. Altınlar kutulardan ve **günlük ödülden** gelir (seri büyüdükçe 10 → 40 altın).

## Geliştirme

Gerekenler: Node.js 18+ (simgeleri yeniden üretmek için Python 3, `rsvg-convert` ve ImageMagick).

```bash
npm install
npm run dev        # http://localhost:5173 (aynı ağdaki telefondan da açılabilir)
npm run build      # dist/ klasörüne üretim çıktısı
npm run icons      # uygulama simgesi ve açılış ekranları (Android, iOS, PWA)
```

Oyun dikey ekranda çalışır.

### Proje yapısı

```
src/
  main.ts    ekranlar (menü, bölümler, tanıtım, oyun, sonuç, karakterler, ayarlar, günlük ödül), döngü
  game.ts    oyun motoru: kutu sıraları, zıplama, düşme, kamera, bölüm kuralları, çizim
  chars.ts   9 karakterin SVG çizimi, nadirlik ve fiyatlar
  coin.ts    altın çizimi (menüler ve oyundaki dönen altınlar)
  i18n.ts    Türkçe / İngilizce metinler ve dil seçimi
  audio.ts   dosyasız WebAudio ses efektleri, fon müziği, titreşim (@capacitor/haptics)
  save.ts    kayıt (@capacitor/preferences + localStorage)
public/      simgeler, gizlilik.html, destek.html, manifest
tools/art/   simge ve açılış ekranı üretici
android/ ios/  Capacitor yerel projeleri
```

## Telefona yükleme

### Android (APK)

- **GitHub Actions:** Her `main` push'unda debug APK derlenir. *Actions → Android APK → son çalışma → Artifacts* altından `jump-or-fall-debug-apk` dosyasını indir, telefona kur (bilinmeyen kaynaklara izin vermek gerekebilir).
- **Codemagic:** `android-apk` iş akışını elle başlat; APK, derlemenin *Artifacts* bölümünde çıkar.
- **Android Studio:** `npm run cap:sync && npx cap open android`

### iOS (App Store / TestFlight)

Codemagic, `main` dalına her push'ta `codemagic.yaml` içindeki `ios-app-store` iş akışıyla derleyip TestFlight'a yükler. İlk kez çalıştırmadan önce:

1. Apple Developer'da bundle ID: `com.damlanur.jumporfallgame` (iOS). Android paket adı `com.damlanurkorkmaz.jumporfall` olarak kalır.
2. App Store Connect'teki Apple ID (`6839620992`) `codemagic.yaml` içinde `APP_STORE_APPLE_ID` olarak yazılı.

**Build numarası** her derlemede otomatik olarak bir artar: Codemagic, App Store Connect'teki (TestFlight ve App Store) en büyük build numarasını okur ve bir fazlasını kullanır; hiç derleme yoksa 1'den başlar. Sürüm numarasını (1.0.0 → 1.1.0) değiştirmek için Xcode'daki `MARKETING_VERSION`'ı güncelle.
3. Codemagic'te App Store Connect API anahtarı (`GunNotuASC`) ve dağıtım sertifikası tanımlı olmalı (Patili Garson ile aynı).

### Tarayıcıdan (PWA)

`pages.yml` oyunu GitHub Pages'e yayınlar (*Settings → Pages → Source: GitHub Actions*). Gizlilik ve destek sayfaları da buradan yayınlanır.

## App Store vitrin görselleri

`tools/store/make_screens.py`, oyun ekran görüntülerinden 1320×2868 (iPhone 6.9") vitrin görselleri üretir: yeşil hediye kurdelesi üstünde başlık, altında açıklama, telefon çerçevesi; 1. ve 5. karede "Reklamsız / İnternetsiz oynanır" rozetleri. Türkçe ve İngilizce başlıklar betiğin başındaki `SLIDES` listesindedir.

```bash
python3 tools/store/make_screens.py <ekran_klasörü> <çıktı_klasörü>   # tr_1..5 ve en_1..5 PNG'leri
```

## App Store bilgileri

- **Gizlilik politikası:** https://damlanurkorkmaz.github.io/jumporfall/gizlilik.html
- **Destek:** https://damlanurkorkmaz.github.io/jumporfall/destek.html
- **Uygulama gizliliği:** Veri toplanmıyor (hesap, reklam, analiz ve uygulama içi satın alma yok).
- **İletişim:** damlanrkorkmaz@gmail.com
- **Cihaz:** iPhone, dikey.

## Yol haritası fikirleri

- Ödüllü reklam: "reklam izle, altını 2 kat al" ve "1 canla devam et" (tasarımlarda var; AdMob eklenince açılır)
- "Reklamları kaldır" ve "satın alımları geri yükle" (uygulama içi satın alma)
- Yeni bölüm kuralları (yaylı kutu, buzlu kutu), haftalık görevler
