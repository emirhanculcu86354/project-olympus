# Polaroid duvarı baştan — 2026-12-30 (v119)

- `js/73`: WebGL ile tuğla duvar, ledli ip, mandala asılı polaroidler. İp ve fotoğraflar fizikle sallanır (çekme, kaydırma, isteğe bağlı telefon eğme), duvarı ledler aydınlatır.
- Dokununca polaroid öne gelir, elle çevrilir, arkasında not durur. Kalp, düzenleme, sırayla oynatma, dört ışık düzeni, lamba, karanlıkta parlayan yazı, yeni fotoğrafın yavaşça belirmesi.
- WebGL olmayan cihazda eski duvar (`js/17`) açılır.

# Bizim Alanımız baştan — 2026-12-29 (v118)

- `js/72` + `css/bizim.css`: saate göre renklenen gökyüzü, kavuşma yaklaştıkça birbirine yürüyen iki ışık, zarftan çıkan günlük mektup, ileri tarihli mektup, anı albümü (fotoğraf eklenir, not ve tarih düzenlenir), özel gün ekleme, kendi kilit ekranı.
- Eski kayıtlar (`dilala_reunion_*`, `dilala_letter_*`), hazır mektuplar, notlar ve polaroid duvarı durur.
- `memories/`: açılmayan 6 fotoğraf düzeldi (uzantı büyük harfti), konum ve cihaz bilgisi silindi, boyut 5,4 MB → 2,2 MB.

# Kardiyoda mevsim teması ve Başlat çubuğu — 2026-12-28 (v117)

- Mevsim teması kardiyo ekranlarına da işler: vurgu renkleri, harita tonları (`js/69` → `TONES`) ve kar, yaprak, ateş böceği tuvali. İzin ısı renkleri hızı anlattığı için değişmez.
- Başlat düğmesinin arkası kapalı: kayan yazılar altından görünmez.

# Kardiyo baştan — 2026-12-28 (v115)

- **Çökme düzeltildi:** iPhone'da ikinci GPS noktasında uygulama kapanıyordu (`track?.speed = (track?.speed …)`: aynı değere hem yazma hem okuma, Swift çalışma anında durduruyor). Sanal iPhone tek nokta verdiği için görülmemişti; bulut denemesi artık 90 nokta geçiriyor ve kaydın ortasında uygulamayı kapatıp geri gelişini de deniyor.
- **Kayıt kaybolmaz:** iPhone'da `TrackRecorder.swift` her satırı diske yazar, uygulama açılınca sürdürür. Web'de satırlar IndexedDB'de durur.
- **Ölçer** (`TrackMeter.swift` = `js/68`): GPS hızı + konum + adım sayacı + barometre; iki sürüm `scripts/takip-deneme.*` ile birebir karşılaştırılır.
- **Yeni ekranlar** (`js/70`, `js/71`, `css/kardiyo.css`): başlangıç (hedef, aralık, hayalet), canlı kayıt, küçültme, bitmiş aktivite, 3B uçuş, haritalı görsel ve GPX.
- **3B harita** (`js/69`): MapLibre + OpenFreeMap, anahtarsız; internet yoksa ızgara üstünde yalnız iz.
- **Canlı nabız:** standart Bluetooth nabız yayını (göğüs bandı ya da yayın açık saat).
- Kilit ekranı ve Dinamik Ada: canlı rota çizgisi, hedef, hayalet farkı, Duraklat düğmesi.

# Kaynaklı mülakat soruları ve saatlik widget — 2026-12-28 (v114)

- **288 yeni soru** (`js/67`, kaynağı `data/sorular-*.txt`): kanun soruları mevzuat.gov.tr'deki güncel metinlerden, tarih ve genel kültür soruları Vikipedi'den. Her sorunun kaynağı ve metinden birebir alıntısı kayıtlı; `scripts/sorular-kur.py` alıntıyı kaynakta bulamazsa dosyayı üretmez.
- Kartlarda, "Tüm sorular"da ve mülakatta cevabın altında kaynak bağlantısı var.
- **Günün sorusu widget'ı** saatte bir yenilenir, soru sayısı kurum başına ~100'den 300'ün üstüne çıktı, cevabın altında kaynağı yazar.
- Hazırlık puanı yeni sorular yüzünden düşmez.

# Ana ekran düzenleme, haftalık rapor, sesler ve yeni ayarlar — 2026-12-27 (v113)

- **Ana ekranı düzenle** (`js/64`): karta basılı tut ya da "Düzenle"ye dokun; sürükleyerek sırala, eksiyle gizle, artıyla ekle. `renderToday` içindeki `<!--s:ad-->` işaretleri bölümleri belirler, düzen `oly2_settings.home`da durur ve buluta eşitlenir. Sade görünüm artık varsayılan.
- **Haftalık rapor** (`js/65`): dört sayfa (özet, güç, hareket ve uyku, koç notu). Seçilen gün (Pazar 18:00 sonrası ya da Pazartesi) ilk açılışta tam ekran gelir, PDF olarak iner ya da paylaşılır, aynı içerik e-postayla gider. Koç notu Gemini anahtarı varsa yapay zekâdan, yoksa kayıtlardan çıkarılır.
- **Bildirim sesleri**: 7 seçenek, hatırlatıcı ve dinlenme için ayrı (`assets/sesler`, `scripts/ses-uret.py`).
- **Ayarlar** (`js/66`): gruplu, kendiliğinden kaydeden ekran; alt ekranlardan geri dönülür.
- **Hareket**: egzersiz süresi artık telefonun saydığı yürüme/koşu ile salon seansının toplamı. Kestirme rehberi kısaldı, "uygulama açılınca" otomasyonuna geçti.

# Hız, Koşularım ve Sade görünüm — 2026-12-27 (v112)

- **Hız:** antrenman geçmişi her çizimde yüze yakın kez çözümleniyordu, artık değişince bir kez (`LS.list`). 4 kat yavaşlatılmış işlemcide Bugün ~600 → ~60 ms, Profil ~450 → ~50 ms. Açılışta görünmeyen modüllerin 66 dış isteği 3'e indi (`loading="lazy"`), oyun müzikleri ancak oyunda yüklenir.
- **Koşularım** (`js/63`): haftalık, aylık, yıllık kilometre, 12 hafta grafiği, en iyi dereceler, bütün geçmiş.
- **Sade görünüm** (`js/64`, varsayılan kapalı): Bugün'ü yeniden sıralar, İlerleme'yi sekmelere ayırır, uzun ızgaraları kısaltır. Hiçbir bölüm silinmez; kapatılınca sayfa aynen eski hâlindedir.
- iPhone: sesli koç açıksa koşuda her kilometre süresiyle okunur (ekran kapalıyken de).

# Hareket, 400 metre ve Strava — 2026-12-27 (v111)

- **Hareket** (`js/60`, `css/hareket.css`): Bugün kartı ve ayrıntı ekranı; adım, kalori, mesafe, egzersiz, kat, uyku, nabız, kilo, saatlik adım, 7/30 günlük grafik, günlük hedefler. iPhone sayacından mesafe, kat ve yürüme süresi de gelir. Kalori Sağlık'tan gelmediyse tahmindir ve öyle yazar.
- **Mesafe koşusu** (`js/61`, `SprintMeter.swift`): 100 m - 5 km; hedefte süre kendisi durur. GPS'in Doppler hızı toplanır, geçiş anı ara değerle bulunur, "çizgiye göre ayarla" ile telefona uydurulur. 400 m derecesi Akademi testine yazılır. JS ve Swift hesabı bulutta karşılaştırılır.
- **Strava** (`js/62`): activities.csv, GPX, TCX ve .gz dosyalarından geçmiş alınır. API Haziran 2026'dan beri Strava aboneliği istediği için kullanılmadı.
- Antrenman geçmişi sınırı 300'den 1500 kayda çıktı.

# Kamp ve canlı ekranlar — 2026-12-27 (v110)

- **Kamp** baştan yapıldı (`js/09-kamp.js`, `css/kamp.css`): gerçek güneş saatine göre değişen sahne, sefer ve hedef havası, akıllı çanta, işaretli rota ve dönüş yönü, fotoğraflı el yazısı defter, kamp ateşi, SOS ışığı, el kitabı. Eski kayıt anahtarları aynı.
- Bildirim sesi: `ios/App/App/olympus.wav` (iPhone, dosya verilmeyen bildirimi sessiz gösteriyordu).
- Dinamik Ada ve kilit ekranı yeniden: set tamamla, dinlenmeyi atla, +15 sn düğmeleri; koşu ve keşifte canlı mesafe ve tempo.
- Altı widget: Bugün, Haftalık program, Mülakat sayacı, Günün sorusu, Hızlı işlemler, Kamp sayacı.
- Telefon paketinde yazı tipleri de içeride. iPhone uygulaması artık iOS 17 ister.

# Mülakat ve tam ekran — 2026-12-27

- **157 yeni mülakat sorusu** (`js/59`); hedef başına 132-155 soru. "Bugünün soruları": aralıklı tekrar (1, 3, 7, 16, 35 gün). "Sesli çalışma": soruyu okur, bekler, örnek cevabı okur; iPhone uygulamasında ekran kapalıyken de.
- iPhone uygulaması tam ekran (üst siyah şerit yalnız PWA'da kaldı).
- Adımlar iPhone'un kendi sayacından (CMPedometer), Sağlık yetkisi olmadan. Kestirme rehberi ayrıntılandı.
- Simgeye basılı tutunca kısayollar. Hazır kestirme dosyası denenip bırakıldı: Apple imza için iCloud girişi istiyor.

# iPhone özellikleri — 2026-12-26

- `ios/App/App/OlympusNative.swift` + `js/58-ios-ozellikler.js`: titreşim, ekran kapalıyken koşu, Face ID kilidi, canlı antrenman sayacı ve dinlenme bildirimi.
- `ios/App/OlympusWidget/`: "Bugün" widget'ı ve Dinamik Ada. Ücretsiz hesapta ortak depo olmadığından widget bilgilerini kendi ayarından alır.
- Kestirmeler ve Siri: su ekle, antrenmanı başlat, sağlık verisi gönder.
- Bulut denemesinde Dinamik Ada görüldü. Konum: sanal iPhone yalnızca ilk noktayı iletiyor (düz CLLocationManager dahil dört ayarda aynı); hareketli ve arka planda takip gerçek telefonda denenmeli.

# Saat uygulaması — 2026-12-26

- `saat/`: Huawei Watch GT 4 için küçük uygulama (antrenman, dinlenme sayacı, su, mülakata kalan gün). `.github/workflows/saat.yml` imzasız derler; imza ve yükleme: `SAAT-KURULUM.md`.
- Saatten telefona aktarma karekodla: saat `olympus://saat?...` gösterir, iPhone uygulaması onay alıp kaydeder (`js/57-saat.js`).
- Program değişirse `node scripts/saat-plan.js` saatteki planı yeniler.

# iPhone uygulaması — 2026-12-26 (v109)

- `ios/`: Capacitor iPhone projesi. `.github/workflows/ios.yml` kurulum dosyasını bulut Mac'te üretir; Apple hesabı gerekmez. Kurulum: `IPHONE-KURULUM.md`.
- Açılıştaki kütüphaneler telefon paketinin içine alındı (Android dahil), internetsiz açılış CDN'e bağlı değil.
- Firebase'in açılışta Google penceresini beklemesi iPhone uygulamasında kapatıldı; giriş ekranı takılıyordu.
- Apple Sağlık: adım, aktif kalori, nabız, uyku, kilo. Çakışan uyku dilimleri bir kez sayılır.
- Yedek ve raporlar iPhone uygulamasında paylaşım sayfasıyla kaydedilir.

# Olympus 3 görünümü ve Mülakat Salonu — 2026-12-26 (v108)

Önceki sürüm: `yedek/2026-12-26-v107` dalı.

## Mülakat
- **Mülakat Salonu** (`js/54`): üç üyeli komisyon sorar, yanıta göre ek soru yöneltir, puanı en sonda karar raporuyla verir. Destekleyici / gerçekçi / baskılı tavır, 5-8-12 soru, sesli okuma, mikrofon, isteğe bağlı ön kamera. Eski üç ayrı prova ekranının yerini aldı.
- **Yapay zekâ düzeltmesi:** Bütün isteklerin başına "sadece fitness konuşan Oly" talimatı ekleniyordu; komisyonun komisyon gibi davranmamasının nedeni buydu. Talimat artık yalnız Oly sohbetinde.
- Kartlar ve rütbe testi tam ekran katmanda yeniden yazıldı; anahtar yoksa salon kendi kendini puanlamayla çalışır.
- Akademi sayfası dört sekmeye ayrıldı: Mülakat, Fiziki, Takvim, Belgeler.

## Düzeltmeler
- Yazı alanına dokununca iPhone'un ekranı büyütmesi (alanlar 16 piksel, iOS'ta ölçek sabit; harita, 3B model ve fotoğrafta yakınlaştırma açık).
- Gün seçince sayfanın kayması ve animasyonların baştan oynaması; tarih alanlarının satırdan taşması.
- Bakım > İşler sekmesi boştu.

## Görünüm
- `css/olympus3.css`: klasik Olympus, KPSS, Business, Garaj, Finans, Araçlar, OlySocial, Bakım, Arcade, kardiyo ve pencereler v2 renk, yazı tipi ve kart düzeninde. OlySocial metinleri Türkçe.
- Super App: canlı özet (mülakata kalan gün, haftalık seans, su) ve gruplanmış modüller.
- Açık tema klasik ekranlarda baştan tanımlandı.

# Düzenleme Notları — 2026-10-23

Değişiklik öncesi dosyaların yedeği: `_yedek_2026-10-23/` (eski `www/` dahil).

## Düzeltilen hatalar
- **Hub → modül geçişi:** `enterAppFromHub` üç kez tanımlıydı; sonraki sürüm sinematik harf geçişini ve Olympus'un `display:flex` ayarını eziyordu. Tek fonksiyonda birleştirildi; Finans kendi banka animasyonuyla `openFinanceScreen()` üzerinden açılıyor.
- **Hub'a dönüş:** `returnToHub` sadece 4 ekranı kapatıyordu. Artık tüm modülleri kapatıyor, arkada çalışan yarış oyunu/DOS emülatörünü de durduruyor. Garaj, Finans ve KPSS kapanışları buradan geçiyor.
- **Kardiyo kaydı:** Story ekranı eklenince koşu/bisiklet kayıtları İdman Geçmişi'ne hiç yazılmıyordu. Düzeltildi (0 km kaydı da engelleniyor).
- **OlySocial:** İkinci açılışta ekran boş kalıyordu; ayrıca zaten giriş yapmış kullanıcıdan sahte bir "Log in" istiyordu ve uygulama içinden Hub'a dönüş yoktu. Doğrudan akışa açılıyor, başlıkta geri butonu var.
- **Akademi (Polis/Jandarma) modu:** Kapatınca var olmayan `profile-screen`'e dönmeye çalışıp boş ekran bırakıyordu. Artık Olympus'a dönüyor.
- **Açılışta son ekran:** Giriş yapılmadan, splash'in üstünde, %60 rastgele çalışıyor ve hiç kaydedilmeyen `jandarma` anahtarını arıyordu. Artık girişten sonra `restoreLastSession()` ile tutarlı çalışıyor.
- **KPSS:** Ölü kopya, ekranı açtığı anda kapatıyordu; geçerli sürümde başlık/geri sayım güncellenmiyordu ve her açılışta yeni interval birikiyordu.
- **E-Plan PDF:** `zoomPDF` tanımsızdı, `html2pdf` kütüphanesi hiç yüklenmemişti (İNDİR çöküyordu). İkisi de düzeltildi; kütüphane sadece indirme anında yükleniyor.
- **Giriş ekranı:** Apple butonunda "GitHub" yazıyordu. Google girişinde yer tutucu EmailJS ID'leri (`SENIN_SERVICE_ID`) hata veriyordu; artık `EMAILJS_SECURITY_TEMPLATE_ID` doldurulunca çalışıyor.
- **Dilala sayacı:** Mod her açıldığında yeni bir 1 sn'lik zamanlayıcı ekleniyordu (sızıntı).
- **CSS:** `padding: … max(18px, )` gibi bozuk değerler yüzünden Hub kartları ekran kenarına yapışıyordu.
- Aynı ID'li ikinci (gizli) FAB menüsü, iki kez yüklenen Leaflet ve sürümsüz Chart.js temizlendi.
- 20+ çift tanımlı fonksiyonun ölü (ezilen) kopyaları silindi; kalan 3 tanesi bilinçli sarmalayıcı.

## Güvenlik
- Diğer kullanıcılardan gelen isim, fotoğraf URL'si, bildirim ve OlySocial mesajları artık `escapeHTML()` / `jsArg()` ile basılıyor (önceden bir kullanıcı adına HTML/JS gömüp başkasının cihazında çalıştırabilirdi).
- ⚠️ `OLYSCORE_API_KEY` (RapidAPI) istemci kodunda açık duruyor; herkes görebilir. Kotanın sömürülmemesi için anahtarı yenileyip bir sunucu/Cloud Function arkasına almak önerilir.

## Yeni
- **Android geri tuşu:** Önceden herhangi bir modülde geri tuşu uygulamayı kapatıyordu. Artık en üstteki ekranı kapatıp Hub'a (Akademi'den Olympus'a) dönüyor.
- **Service Worker:** `sw.js` hiç kayıtlı değildi. Kaydedildi; HTML/JS/CSS için önce-ağ (güncellemeler hemen gelir), medya için önce-önbellek stratejisi.
- **Android build:** `www/` ana koddan çok eskiydi. `npm run build` artık `www/`'yu güncel dosyalarla yeniden oluşturuyor; `npm run android` build + `cap sync` + Android Studio.

## Tasarım
- Hub'daki 2. ve 3. sayfa kartları (Finans, Garaj, OlyScore, OlySocial, OlyOS, Maintain) inline stillerden ortak kart sistemine taşındı; beyaz OlySocial kartı karanlık temaya uyarlandı.
- Oly asistanı daha ince bir kenar sekmesi oldu ve kendi arayüzü olan modüllerde (Arcade, Finans, Garaj, OlyScore, OlySocial, OlyOS, Maintain, aktif idman) gizleniyor.

## script.js modüllere bölündü
13 bin satırlık `script.js`, `js/` klasöründe 29 dosyaya bölündü (davranış değişmedi). Her dosyanın başında ne içerdiği yazıyor.

- Dosyalar klasik `<script>` olarak **olympus.html'deki sırayla** yüklenir ve aynı global kapsamı paylaşır; `window.x = …` ile tanımlı fonksiyonlar ve `onclick="…"` bağlantıları olduğu gibi çalışır.
- Sıra önemlidir: yeni dosya eklersen `olympus.html`, `sw.js` (APP_SHELL) ve `scripts/js-order.json` listelerine aynı sırayla ekle.
- Bölme sırasında AST ile kontrol edildi: hiçbir dosya, yüklenirken kendisinden sonra gelen bir dosyadaki fonksiyonu çağırmıyor; birleştirilmiş içerik orijinalle satır satır aynı.
- Orijinal tek dosya: `_yedek_2026-10-23/script_bolunmeden_once.js`.

---

# Olympus 2.0 — Spor Modülü Yenilemesi (2026-10-25)

Hub'daki **Olympus** kartı artık yeni spor modülünü açıyor. Eski tasarım silinmedi: yeni modülde **Ayarlar → Klasik Olympus** ile açılır; iki ekran aynı verileri (olympus_* anahtarları) kullanır, hiçbir kayıt kaybolmaz.

**Dosyalar:** `css/olympus2.css` (tasarım sistemi), `js/30-olympus2-cekirdek.js` (veri & hesap motorları), `js/31-olympus2-ekranlar.js` (ekranlar), `js/32-olympus2-oynatici.js` (canlı antrenman). Tümü `window.O2` ad alanında; eski koda dokunmaz.

## Tasarım dili: "Olympus Noir"
Derin siyah zemin, ince grafit yüzeyler, sadece vurgu için şampanya-altın gradyan; fonksiyonel renkler (toparlanma yeşili, efor turuncusu, su mavisi, uyku moru). Manrope tipografi, tablo rakamları, yaylı (spring) geçişler, cam efektli yüzen sekme çubuğu ve ortada "Başlat" küresi.

## Ekranlar
- **Bugün:** Hazırlık skoru (uyku + kas toparlanması + antrenman yükünden 0-100), su / hareket / haftalık seans halkaları, günün seansı kartı (çalışacak kaslar figür üzerinde), haftalık seri, hızlı kayıt (su, kilo, uyku, kardiyo), Oly Koç önerileri + Gemini ile "Derin analiz".
- **Antrenman:** Faz 1-2-3 ve manuel oluşturucuyla kaydedilen **özel programlar artık gerçekten seçilebiliyor**; gün seçici, hareket listesi (en iyi set, tahmini 1RM, akıllı öneri, teknik videosu), 1RM hesaplayıcı, seans geçmişi.
- **Beslenme:** Vücut ağırlığına ve günün karbonhidrat tipine göre hesaplanan makro halkası, öğün zaman çizelgesi (alternatif öğün, yendi işareti), animasyonlu su şişesi, günlük takviye listesi.
- **İlerleme:** Kilo trendi, yağ oranı (US Navy), haftalık hacim grafiği (8 hafta), 12 haftalık tutarlılık ısı haritası, ön/arka kas toparlanma haritası, kişisel rekor tablosu, ölçüler, gelişim fotoğrafları, haftalık rapor e-postası.

## Canlı antrenman oynatıcısı
- Set tablosu: önceki performans, **progresif yüklenme önerisi** (tekrar aralığının tepesine ulaştıysan ağırlığı +2.5 / +5 kg artırır), ağırlık sonraki setlere taşınır.
- Dinlenme sayacı: halka animasyonu, ±15 sn, son 3 saniye titreşim, bitişte ses + titreşim; arka planda da doğru sayar (zaman damgası tabanlı).
- **Anlık kişisel rekor tespiti** (Epley 1RM) ve konfetili kutlama.
- Ekran kilitlenmez (Wake Lock); oynatıcı küçültülünce sekme çubuğunun üstünde canlı seans kapsülü; uygulama kapansa bile seans kaldığı yerden devam eder.
- Seans özeti: süre, hacim, set, rekorlar, çalışan kaslar, zorluk puanı, not, paylaş.
- Kayıt eski sisteme de yazılır (İdman geçmişi, egzersiz rekorları, kas yorgunluğu, Olympus puanı, "Antrenman Yapıldı" görevi) ve Firestore'a (`users/{uid}.training`) senkronlanır; başka cihazdaki seanslar açılışta birleştirilir.

## EmailJS (tamamlandı)
- Panelde yeni **"Olympus Bildirim"** şablonu oluşturuldu (`template_s3u8pzd`): koyu/altın premium HTML tasarım, değişkenler: `subject, preheader, eyebrow, headline, message, {{{content_html}}}, to_name, to_email`.
- `sendOlympusMail()` ortak motoru: **yeni cihazdan giriş uyarısı** (tüm giriş yöntemleri; aynı cihazda bir kez), **hoş geldin e-postası** (kayıtta), **haftalık performans raporu** (yeni haftanın ilk açılışında, ayarlardan kapatılabilir; İlerleme'den elle de gönderilebilir).
- Eski "Welcome" şablonu (`template_ec7zmcb`) yedek olarak duruyor. Ücretsiz plan: ayda 200 e-posta.

---

# Olympus 2.0 · Güncelleme 2 (2026-10-25)

## Mod geçişleri
- **Klasik ↔ 2.0:** Klasik ekranın başlığına altın **"✦ 2.0"** düğmesi eklendi; artık klasiğe geçip geri gelebiliyorsun. Arena ve Sporlar gibi klasik ekranda yaşayan bölümler 2.0'dan açıldığında, kapatınca otomatik olarak 2.0'a dönülüyor.
- **Dilala modu:** Ortak `setDilalaMode()` motoru; 2.0'da **Ayarlar → Dilala modu** anahtarıyla açılıp kapanıyor (şifre sorulur). Açıkken tüm arayüz altından gül tonlarına döner, "Bizim Alanımız" kartı görünür, Dilala programı/diyeti/görevleri yüklenir.

## Program oluşturucu (yeni)
- **Yapay zekâ ile:** Hedef, gün sayısı, seviye, süre, ekipman, öncelikli bölge ve not seçilir. Gemini anahtarı varsa gerçek 7 günlük program üretilir; yoksa ya da yanıt bozuksa Olympus akıllı şablonu (PPL / Üst-Alt / Tüm vücut, ekipmana göre hareket seçimi, hedefe göre set-tekrar-tempo-RPE) devreye girer. Eski sihirbaz sadece ayarları kaydediyordu, program üretmiyordu.
- **Manuel:** Gün ekle/sil, dinlenme günü, hareket ara/ekle (özel ad da yazılabilir), set-tempo-RPE düzenle, sırala. Taslak otomatik saklanır.
- Kaydedilen program **aktif program olur** ve Antrenman sekmesindeki "Programlarım"dan düzenlenip silinebilir.

## Eklenen özellikler
- Günlük görevler (klasikle ortak), Keşfet (Arena, Sohbet, Sporlar, Kardiyo, Kamp, Rozetler, Zen, Mini oyun), bildirim zili, rozet koleksiyonu.
- Tüm kayıtlar: nabız, adım, aktif kalori, ölçüler, takviye stoğu. Beslenme'de FatSecret kısayolu.
- **Ekspres antrenman** (ilk 4 hareket, en fazla 2'şer set), Oly Koç'ta **plato/deload uyarısı**, "Oly'ye sor" sohbeti.

## E-posta: emirhan@culbase.com
- EmailJS'e Google Workspace servisi bağlandı: `service_culbase` (emirhan@culbase.com). Tüm uygulama e-postaları buradan gider; hata olursa eski kişisel Gmail servisi (`service_8a342ow`) otomatik yedek.
- "Olympus Bildirim" şablonu: gönderen adı "Project Olympus · CULBASE", yanıt adresi emirhan@culbase.com.

---

# Olympus Training (2026-10-26)

Spor modülü artık uygulamanın kendisi: **Olympus Training**. Ayrı kurulum yok; aynı uygulama, aynı veriler.

## Marka
- Yeni logo: Olympos zirvesi + halter barı + yıldız (`assets/olympus-training-mark.svg`). Android ikonları, PWA ikonları ve uygulama adı "Olympus Training" olarak güncellendi.
- Yeni açılış: 10 saniyelik video yerine ~2,5 sn'lik logo çizim animasyonu.
- Yeni giriş/kayıt ekranı (Olympus Noir). Form kimlikleri ve giriş fonksiyonları değişmedi.

## Açılış ve gezinme
- Girişten sonra doğrudan **Olympus Training** açılır. Super App (eski hub modülleri) **Training → Ayarlar → Super App**'te.
- Ayarlar → "Uygulama açılışı" ile istersen tekrar Super App ile açılacak şekilde değiştirebilirsin.
- Hub baştan tasarlandı ve ikiye ayrıldı: **Olympus Training** (canlı özetli uygulama kartı) / **Super App** (anı karuseli, durum widget'ı, tüm modüller). Karusel, widget ve selamlama mantığı aynı.
- Geri tuşu: Training ana ekranında uygulamadan çıkar; alt sayfa/oynatıcı/sekme açıkken önce onları kapatır; Super App'ten Training'e döner.
- Dilala modu ve tüm Super App modülleri yerinde duruyor.

## Spor tarafına eklenenler
- **Kardiyo (GPS):** Koşu, yürüyüş, bisiklet. Canlı koyu harita ve rota, mesafe, süre, tempo/hız, kalori, otomatik kilometre bölümleri, duraklat/devam, ekran açık kalır. Seans detayında rota haritası ve bölüm grafiği. Haftalık rapora ve İlerleme'ye kardiyo km'si eklendi.
- **Nefes (4-7-8):** Animasyonlu, 4 turluk nefes egzersizi (Zen yerine).
- **Hareket geçmişi:** Egzersiz detayında ve rekor tablosundan 1RM gelişim grafiği + seans seans setler.
- **Haftalık seri:** Haftalık hedefe üst üste kaç hafta ulaşıldığı (Bugün ve İlerleme'de).
- Kardiyo yorgunluğu mesafeyle orantılı hesaplanıyor; günün antrenman kartı sadece ağırlık seanslarını "tamamlandı" sayıyor.

---

# Olympus Training · Güncelleme 2 (2026-10-27)

## Daha hızlı açılış
- Açılış artık sayfa açıldıktan ~1,3 sn sonra biter (önce: giriş kontrolünden sonra sabit 2,6 sn + animasyon).
- Tüm scriptler `defer`: açılış animasyonu kütüphaneler yüklenmeden hemen çizilir.
- Three.js (+GLTF/DRACO), JS-DOS ve model-viewer artık başlangıçta yüklenmiyor; sadece yarış oyunu, Arcade ve Garaj açılınca indiriliyor.
- Android'in yerel açılış görseli (eski Project Olympus) yeni logoyla değiştirildi; iki farklı açılış ekranı arka arkaya gelmiyor.

## Yeni spor özellikleri
- **Besin günlüğü:** 28 hazır Türk mutfağı besini + özel besin, porsiyon seçimi, öğünlere göre liste; alınan kalori/protein/karb/yağ hedefe karşı (Beslenme sekmesi). Son kullanılanlar üstte.
- **Isınma setleri:** Bileşik hareketlerde çalışma ağırlığına göre otomatik ısınma önerisi (bar×10, %50×5, %70×3, %85×1).
- **Plaka hesaplayıcı:** Halter hareketlerinde taraf başına plakalar, görsel bar çizimi (20/15/10 kg bar seçenekleri).
- **Profil sayfası** (sağ üstteki fotoğraf): ömür boyu istatistikler, 12 başarım (ilerleme çubuklu), aylık antrenman takvimi (günlere dokununca seans), **CSV dışa aktarma**.
- **Hareket kütüphanesi:** 59 hareket, kas/ekipman filtresi, arama, 25 temel harekete Türkçe teknik ipuçları, 1RM geçmişi.
- **Önce/Sonra:** Gelişim fotoğraflarını kaydırıcıyla karşılaştırma, kilo/bel farkıyla.

## Tasarım
- Arena, Sporlar, Sohbet ve Kardiyo merkezi Olympus Noir renk/tipografisini aldı; Training'den açıldıklarında klasik üst bar/alt menü gizlenir, geri tuşu Training'e döner.
- Antrenman ekranında açılan alt sayfalar (Hareketler listesi, Plaka) artık ekranın arkasında kalmıyor (katman hatası düzeltildi).
- Antrenman aksiyonları 2×2 ızgara; beslenme makro etiketleri dar ekrana sığıyor.

---

# Olympus Training · Güncelleme 3 (2026-10-31)

Yeni modül: `js/36-olympus2-gelismis.js`. Yeni bağımlılık: `@capacitor/local-notifications` (Android bildirimleri).

## Analiz
- **Hacim dengesi (İlerleme):** Son 7 günde kas grubu başına çalışma seti; 10-20 set ideal bant, eksik kalan kaslar yazılır.
- **Güç seviyesi:** Bench, Squat, Romanian Deadlift, Military Press, Barbell Row için vücut ağırlığına göre seviye (Başlangıç → Elit) ve bir sonraki seviye için gereken 1RM.
- **Hedef kilo:** Hedef belirle; son 8 haftanın tartı eğiliminden haftalık hız ve tahmini varış tarihi.
- **Uyku & nabız trendi:** Son 14 kayıt, çift eksenli grafik ve ortalamalar.

## Motivasyon
- **Meydan okumalar (Profil + Bugün):** Aylık 16 seans / 50 km / 50 ton / 5 rekor; ilerleme çubuğu, tamamlanınca kutlama. Ay sonuna 7 günden az kaldıysa gelecek ayınkiler sunulur.
- **Paylaşım kartı:** Her seans/kardiyo için 1080×1920 (hikâye boyutu) görsel: logo, istatistikler, rekorlar ya da rota. Telefonda doğrudan paylaşım menüsü açılır. Seans özetindeki "Paylaş" artık kaydedip bu kartı üretir.
- **Sesli koç (Ayarlar):** Dinlenme bitince sıradaki seti (ağırlık/tekrar), hareket geçişlerini ve kişisel rekorları Türkçe sesli söyler.

## Beslenme
- **İnternette ara:** Open Food Facts veritabanında ürün arama (100 g değerleriyle), anahtar gerekmez.
- **Barkod tara:** Destekleyen cihazlarda kamerayla barkod okuma; desteklemeyenlerde barkod numarası elle girilir.

## Hatırlatıcılar ve kısayollar
- **Hatırlatıcılar (Ayarlar):** Günlük antrenman (saat seçilebilir), su (10:00-20:00 arası 2 saatte bir), sabah uyku kaydı. Android'de uygulama kapalıyken de gelir; tarayıcıda uygulama açıkken. Bildirime dokununca ilgili ekran açılır.
- **Uygulama ikonu kısayolları (PWA):** Antrenmanı başlat, Su ekle, Kardiyo, Besin ekle (`?action=…`).

**Android'e kurmadan önce:** `npm install` (yeni eklenti) → `npm run android`.

# Olympus Training · Güncelleme 4 — Akademi, yedek, hatırlatıcılar (2026-10-31)

## Olympus Akademi (TSK · Jandarma · Polis)
- Eski POMEM/JASEM modu yerine Training içinde yeni **Akademi** ekranı (`js/38-olympus2-akademi.js`): üç branş, branş başına hedefler (MSÜ, Uzman Erbaş, Sözleşmeli Er, Subay · JAMYO, JSGA, J. Uzman Erbaş · POMEM, PMYO, PAEM), erkek/kadın normları.
- **Hazırlık skoru:** fiziki test (%40), mülakat kartları (%30), belge listesi (%15), son 14 gündeki istikrar (%15).
- **Fiziki yeterlilik:** FYT (mekik, şınav, 400 m) ve parkur (7 istasyon · 70 m) için baraj/hedef çubukları, puan, en iyi değer, test geçmişi; istasyon turlu kronometre ve 1 dakikalık tekrar sayacı. Normlar tahmini; "Normlar"dan ilana göre düzenlenir.
- **Mülakat:** branşa özel + kişisel + 175 genel kültür sorusu; bilinmeyenleri öne alan kart çalışması, 60 sn süreli 5 soruluk prova (sesli okuma, Gemini komisyon değerlendirmesi), rütbe & teşkilat testi, eski kameralı simülatöre geçiş.
- Sınav takvimi (yazılı / fiziki / mülakat geri sayımı), belge kontrol listesi, branş hazırlık programını tek dokunuşla Training'e kurma, resmi ilan bağlantısı. Eski kayıtlar (mülakat tarihi, parkur süresi) ilk açılışta içe aktarılır.

## Veriler artık silinmiyor (bulut yedeği)
- `js/37-olympus2-yedek.js`: tüm modüllerin yerel verisi (olympus_*, oly2_*, dilala_*, kpss_*, finans, garaj, futbol, culbase) her değişiklikte `users/{uid}/kv` altına yedeklenir; büyük değerler (fotoğraflar) parçalanır.
- Uygulama ana ekrandan/yer işaretlerinden kaldırılıp yeniden eklenince aynı hesapla giriş yapıldığında her şey otomatik geri yüklenir (yeni cihazda bulut önceliklidir, sonra en yeni değişiklik kazanır).
- Ayarlar → **Veri & yedek**: durum, şimdi yedekle, buluttan geri yükle, JSON dosyasına aktar/içe al. Tarayıcıdan kalıcı depolama izni istenir. Gemini anahtarı buluta yazılmaz.

## Hatırlatıcılar: telefon + e-posta
- Antrenman bildirimi artık o günün seans adıyla gelir, dinlenme günlerinde ve o gün antrenman yapıldıysa gelmez (7 günlük takvim her açılışta tazelenir).
- Yeni **Akademi çalışması** hatırlatıcısı (sınava kalan günle).
- **E-posta hatırlatıcısı:** `apps-script/olympus-hatirlatici.gs` (Google Apps Script). Firebase kimliği sunucuda doğrulanır, mail yalnızca hesabın kendi adresine gider; sınavlara 30/7/1 gün kala ayrıca uyarır. Kurulum adımları dosyanın başında.

## Antrenman
- **Süperset:** oynatıcıda iki hareketi eşle; A1 → dinlenmeden A2 → dinlen → A1.
- **Set başına RPE:** dinlenme ekranında son setin zorluğu (6-10). Öneri motoru kullanır: RPE ≤ 7 → yük artır, RPE 10 → aynı yükte kal.
- **Haftalık koç** (İlerleme): hedef seans, eksik kas grupları, plato/hacim/hazırlık ve Akademi takvimine göre 3-4 somut adım; "AI planı" ile Gemini'den 7 günlük plan.
- **Haftalık sıralama** (`js/39-olympus2-koc.js`): isteğe bağlı katılım, `leaderboard/{hafta}/users/{uid}`.

## Güvenlik
- `firestore.rules`: kullanıcı belgesine sadece sahibi yazar (diğerleri yalnızca takip/bildirim/ortak maç alanları), yedek yalnızca sahibine açık, sohbetler yalnızca iki tarafa, sıralamada herkes yalnızca kendi satırını yazar. Firebase Console'dan yayınlanmalı.

# Olympus Training · Güncelleme 5 — Akademi+, Health Connect, e-posta servisi (2026-10-31)

## Akademi
- **Boy & kilo:** profildeki boy/kiloya göre VKİ, uygun aralık çubuğu, boyuna göre izin verilen kilo aralığı, asgari boy kontrolü ve aralığa girmek için kaç kilo/hafta gerektiği. Normlar (VKİ 18-27, boy 167/160 cm) tahmini, "Normlar"dan düzenlenir.
- **Test grafiği:** resmi etkinliğin (parkur / mekik) zaman içindeki gelişimi; baraj ve hedef çizgileriyle (süre testlerinde eksen ters: yukarı = daha iyi).
- **Sınava giden yol:** fiziki test tarihine göre Temel → Yoğunlaşma → Azaltma → Taper dönemleri; son 7 gün gün gün azalan yüklenme planı (G-7 son simülasyon … G-1 tam dinlenme, test günü rutini).
- **Sesli prova:** mikrofonla konuşma Türkçe yazıya dönüşür; süre bitince ya da "Cevabı göster"de Gemini komisyon değerlendirmesi otomatik gelir, puanlar prova sonunda ortalanır ve saklanır.

## Health Connect (Android)
- `js/40-olympus2-saglik.js` + `@capgo/capacitor-health`: adım, aktif kalori, dinlenik nabız, uyku ve kilo son 7 gün için otomatik okunur (yalnızca okuma), mevcut kayıtlara yazılır; hazırlık skoru, halkalar ve VKİ bunları kullanır.
- Ayarlar → Health Connect: bağlan / şimdi eşitle / bağlantıyı kes. `privacypolicy.html` Health Connect izin ekranı için eklendi. Android minSdk 24 → 26.

## E-posta hatırlatıcıları canlı
- Apps Script servisi emirhan@culbase.com hesabında yayınlandı (15 dk tetikleyici kurulu); adres uygulamaya varsayılan olarak gömüldü. Ayarlar → Hatırlatıcılar → "E-posta ile de hatırlat"ı açmak yeterli.

# Akademi düzeltmesi — branşa göre doğru fiziki test (2026-11-01)
- **Jandarma (JAMYO, JSGA, Uzman Erbaş) ve Polis (POMEM, PMYO, PAEM):** fiziki yeterlilik artık yalnızca süreli parkur (7 istasyon, ~70 m). Yanlışlıkla eklenmiş "destek" şınav ve 400 m kaldırıldı; Jandarma Uzman Erbaş TSK testinden parkura alındı.
- **TSK:** mekik (1 dk), şınav (1 dk), 400 m; her etkinliğin kendi sayaç / kronometre düğmesi var.
- Parkur puanlaması ilan tablosuna göre: ≤40 sn 100 puan, 48 sn 60 puan (baraj), ≥50 sn 0 puan (kadın 45 / 53 / 55). Puan tablosu kartta görünüyor; Normlar'dan üç değer de düzenlenebiliyor.
- Parkur istasyonları rehberi ve kronometrede istasyon adlarıyla tur süreleri.
- Test sonuçları branşa göre ayrıldı (POMEM parkuru Jandarma skorunu etkilemiyor). Dönem tavsiyeleri parkur / FYT'ye göre ayrı.

# Olympus Training · Güncelleme 6 — Bildirim merkezi, Akış, AI diyet planı (2026-11-01)

## 🔔 Bildirim merkezi (js/41)
- Tüm hatırlatıcılar tek takvimden üretiliyor: antrenman, **günlük akış blokları**, **öğün saatleri**, Akademi, su, uyku. Sessiz saatler (su hatırlatıcısı susar), akış blokları için "X dk önce" seçeneği.
- Üç kanal: Android yerel bildirim (uygulama kapalıyken, internetsiz) · **web push** (iPhone/Android ana ekran uygulaması kapalıyken; Firebase Cloud Messaging + Apps Script sunucusu) · e-posta (antrenman ve Akademi).
- Ayarlar → Bildirimler: kanal durumu (izin, iPhone'da ana ekrana ekleme uyarısı), "Sıradaki bildirimler" önizlemesi ve **Test et** düğmesi.
- Takvim her açılışta ve uygulama öne geldiğinde ileri kaydırılıyor; antrenman yapıldıysa o günün hatırlatıcısı düşüyor; çift bildirim engellendi.
- Service worker `push` olayını işliyor; Apps Script sunucusu 5 dakikada bir saati gelen bildirimleri gönderiyor (`apps-script/olympus-hatirlatici.gs`, `appsscript.json`).

## 🕒 Akış — günlük rutin (js/42, Dayflow'un sade sürümü)
- Haftanın günlerine göre tekrarlayan rutin blokları + o güne özel görevler; saat çizelgesi, "şimdi" çizgisi, aktif blokta kalan süre, blok tamamlama, gün halkası.
- Antrenman bloğu o günün programından başlık alır (dinlenme gününde aktif dinlenme), Akademi ve öğün blokları ilgili ekranlara bağlanır.
- Hazır şablonlar (Akademi hazırlık günü, iş/okul günü, hafif gün), alışkanlıklar (su/antrenman/Akademi otomatik işaretlenir, seri sayacı), 25/50/90 dk odak zamanlayıcı.
- **AI ile planla:** "9-12 arası KPSS, akşam 7'de antrenman, 1 saat kitap" gibi bir cümleden blokları yerleştirir (Gemini; anahtar yoksa cihaz içi Türkçe ayrıştırıcı).
- Bugün ekranında "Şimdi / Sıradaki" kartı, Keşfet'te Akış kutusu.

## 🥗 AI diyet planlayıcı (js/43)
- Hedef (yağ yakımı / koruma / kas), kalori, 3-5 öğün, ilk-son öğün saati, tercihler (Türk mutfağı, pratik, bütçe, yüksek protein, vejetaryen, laktozsuz, glutensiz) ve sevilmeyenlere göre 7 günlük plan; antrenman ve dinlenme günü ayrı kalori.
- Her öğünde 3 seçenek: "Değiştir" ile geçiş; öğün işaretlenince kalori/makrolarıyla besin günlüğüne eklenir (geri alınca çıkar). Günlük hedefler planla eşleşir.
- Gemini yoksa cihaz içi şablon motoru (Türk mutfağı besin tabanı, porsiyon ölçekleme). Haftalık alışveriş listesi (kopyalanabilir). Öğün saatleri bildirim takvimine girer.

# Olympus Training · Güncelleme 7 — Masaüstü, günün özeti, sınav modu (2026-11-01)

## 🖥️ Masaüstü (PC) düzeni (js/45 + CSS)
- 1024 px ve üstü: alt sekme çubuğu sol kenar menüye dönüşür (Bugün, Antrenman, Beslenme, İlerleme + Akış, Akademi, Kütüphane, Profil, Bildirimler; üstte "Antrenmana başla").
- 1280 px ve üstü: sağda canlı "Günün paneli" — hazırlık halkası, sıradaki akış blokları (tıkla-tamamla), hızlı kayıt (su, kilo, uyku, besin), akıllı uyarılar, Akademi geri sayımı. Dakikada bir tazelenir.
- Alt sayfalar ortada pencere olarak açılır, kartlarda fare etkileşimi, ince kaydırma çubuğu, geniş ızgaralar.
- Klavye: 1-4 sekmeler · F Akış · A Akademi · P Profil · B antrenmana başla · N yeni blok (Akış) · Esc geri.

## ☀️ Günün özeti
- Bugün ekranının başında: bugünkü seans, hazırlık, akış ilerlemesi, sınava kalan gün, sıradaki 3 blok ve dünden kalan eksikler. Gün içinde başlığı değişir (özet / durum / kapanış), gün boyu gizlenebilir.
- Sabah bildirimi (varsayılan 07:30): seans, ilk blok ve sınav geri sayımı.

## 🎯 Akademi sınav modu
- Fiziki test tarihine göre antrenman programı kendini ayarlar: 8-14 gün kala set sayısı %40 azalır, son 7 gün taper planı (simülasyon, kısa hız, keskinleştirme, dinlenme), sınav günü dinlenme.
- Akış'a otomatik bloklar: sınav günleri, bir gün önce belge/kıyafet hazırlığı, mülakat haftası her akşam prova, 7 gün kala son simülasyon.

## 📝 Haftalık değerlendirme
- Cumartesi akşamı – Pazartesi: hafta özeti (seans, akış, uyku), enerji / ruh hali / stres / uyku kalitesi, iyi giden – zorlayan, gelecek hafta hedefi ve odak. Gemini gelecek haftayı planlar (anahtar yoksa kurala dayalı öneri). Geçmiş değerlendirmeler İlerleme'de. Pazar 20:00 bildirimi.

## 👆 Tek dokunuşla kayıt
- Bildirimlerde düğmeler: akış bloğu "Tamamlandı", öğün "Yedim" (günlüğe eklenir), su "+250 ml". Android'de yerel bildirim düğmeleri; web'de (Android/masaüstü Chrome) service worker kuyruğu — uygulama açılınca işlenir. iOS bildirim düğmesi desteklemez.

## ⚠️ Akıllı uyarılar
- Uyku 3 gün 6,5 saatin altında, protein 2 gün hedefin %70'inin altında, dün az su, 4+ gün antrenmansız, hazırlık düşük antrenman günü, 2 haftadır gelişmeyen Akademi testi, dün akışın yarısı yapılmadı, haftalık hedef tamam. Bugün ekranında ve masaüstü panelinde; günlük kapatılabilir; önemli uyarı 12:30'da bildirim.

# Olympus Training · Güncelleme 8 — AI ve günlük kullanım özellikleri (2026-11-01)

## Antrenman (js/46)
- **Sesli set kaydı:** Oynatıcıda "Sesli kaydet" → "60 kilo 8 tekrar", "altmış iki buçuk kilo on tekrar", "sekiz tekrar" gibi cümleler sete yazılır ve set tamamlanır (Türkçe sayı kelimeleri de anlaşılır).
- **Seansa özel ısınma:** İlk sete başlamadan, o günün kaslarına göre 6-10 hareketlik ~5 dk mobilite akışı; sayaçlı, sesli yönlendirmeli.
- **Ağrı & sakatlık kaydı:** Bölge + şiddet; kayıt açıkken o bölgeyi yoran hareketlerde oynatıcı uyarır ve aynı kası çalıştıran, eklemi daha az zorlayan alternatifleri önerir (tek dokunuşla seansta değiştirir). Akıllı uyarılarda ve profilde görünür.

## Beslenme
- **Fotoğraftan kalori:** Tabak fotoğrafı → Gemini yiyecekleri, gramajı ve makroları tahmin eder → seçilenler öğüne eklenir.
- **Dışarıda yiyeceğim:** Plandaki bir öğün için hafif/normal/ağır seçilir; kalan yenmemiş öğünlerin porsiyonu günlük hedefe sığacak şekilde otomatik ayarlanır.

## Akademi
- **AI komisyon:** Gerçek mülakat akışı — 5 ana soru, yüzeysel cevaplara takip sorusu, sorular sesli okunur, cevap yazılı ya da sesli; sonunda 100 üzerinden puan ve 3 maddelik geri bildirim.
- **Güncel olaylar destesi:** Gemini 10 güncel soru-cevap kartı üretir, Akademi destesine "Güncel (AI)" olarak eklenir (doğruluk kontrolü uyarısıyla).

## Profil
- **Aylık rapor:** Seanslar, rekorlar, kilo, uyku, Akademi testleri ve haftalık değerlendirmeler tek sayfa; yazdır → PDF.
- **Veri & gizlilik:** Kategori bazında veri boyutu, tümünü indir, tüm verileri (cihaz + bulut yedeği) "SİL" onayıyla kalıcı silme.

# Bildirim merkezi + iPhone üst bulanıklık düzeltmesi (2026-11-01)
- **Yeni bildirim merkezi (zil, js/47):** Sağdan kayan panel (masaüstünde yüzen pencere). "Şimdi senin için" akıllı kartları (bugünkü seans, uyarılar, eksik uyku/su, haftalık değerlendirme, sıradaki hatırlatma, kapalı push), tek dokunuşla aksiyon düğmeleri; Tümü / Sosyal / Antrenman / Akademi / Sistem filtreleri; Bugün · Dün · Bu hafta gruplaması; yeni bildirimlerde renkli nokta; tek tek silme, tümünü temizle, ayarlara geçiş; boş durumda animasyonlu zil.
- Sosyal bildirimler (maç daveti, takipçi) artık burada; uygulama olayları da yazılıyor: yeni rekor, haftalık hedef tamam, Akademi test rekoru. Zil rozeti gerçek okunmamış sayısını gösterir.
- **iPhone üst bulanıklık:** Gizli toast, çentik payı yüzünden durum çubuğunun arkasında bulanık leke bırakıyordu — gizliyken tamamen görünmez ve filtresiz. Ek olarak her ekranda durum çubuğunun arkası düz siyah şeritle kapatıldı; klasik "dinamik ada" da gizliyken görünmez.

# iPhone durum çubuğu (2026-11-01)
- apple-mobile-web-app-status-bar-style → black: durum çubuğu düz siyah, sayfa altından başlar. Saydam ayarda iOS üst kenara kendi bulanıklık efektini çiziyordu.
- iOS bu ayarı yalnızca Ana Ekrana Ekle sırasında okur: eski ayarla kurulmuş iPhone'larda günde bir kez yeniden ekleme rehberi çıkar (önce yedekle, kaldır, Safari'den yeniden ekle; veriler buluttan geri gelir).

# TSK resmi FYT puanlaması (2026-11-03)
- Mekik (2 dk), şınav (2 dk) ve 400 m puanları MSB 2026 Astsubay Temini Kılavuzu Tablo-5'e (erkek) göre birebir hesaplanıyor. Baraj her testte 10 puan (mekik 24, şınav 11, 400 m 1:28). Koşuda salise bir üst saniyeye sayılır.
- Akademi'de FYT ortalaması, barajın altında kalan test uyarısı, "Sonraki: 53 tekrar → 82 puan" ipucu ve son sonucu işaretli tam puan tablosu var. Sayaç 2 dakika.
- TSK erkek boy-kilo kontrolü VKİ yerine Tablo-4 nomogramıyla yapılıyor (asgari boy 168 cm, boya göre alt/üst kilo).
- Bugün ekranında "TSK fiziki test" kartı: son mekik, şınav ve 400 m değeri ile puanları. Jandarma ve Polis seçiliyse parkur süresi gösterilir.
- Kadın puan tablosu henüz eklenmedi; kadın değerleri tahmini kalıyor.

# Antrenman erteleme ve ayrıntılı geçmiş (2026-11-06)
- "Yarına ertele": o gün dinlenmeye döner, program (diyet ve bildirimler dahil) bir gün kayar; "Ertelemeyi geri al" ile eski haline döner. Kayıt: oly2_postponed.
- Dün antrenman günüyse ve yapılmadıysa Bugün ekranında "Dün: … yapılmadı" kartı çıkar: "Bugüne al" ya da "Atla".
- Koşu detayı: kaydırılıp yakınlaştırılabilen harita, km'ye göre hızlı (yeşil) → yavaş (turuncu) renklenen rota, km işaretleri, başlangıç/bitiş noktaları, büyütme, en hızlı km, önceki koşuyla tempo/mesafe kıyası, km bölümlerinde bir öncekine göre fark.
- Güç antrenmanı detayı: ön/arka vücut figürü, kas grubu başına hacim, her hareket için set tablosu (kg, tekrar, RPE, tahmini 1RM; en iyi set vurgulu), önceki seansa göre 1RM farkı, aynı antrenmanla hacim/süre kıyası, rekorlar ve puan.
- Son seanslar listesinde koşuların yanında küçük rota çizimi.

# Mevsim temaları, hava durumu, ev kardiyosu (2026-12-25)
- **Ayarlar → Mevsim teması:** Kapalı / Mevsime göre / Kış (kar) / İlkbahar (çiçek yaprakları) / Yaz (ateş böcekleri) / Sonbahar (yapraklar). Efekt yoğunluğu: Yok / Hafif / Normal / Yoğun. Olympus Training ve hub ekranında çalışır, varsayılan kapalı.
- Oynatıcı, kardiyo, alt sayfa ya da bildirim paneli açıkken ve uygulama arka plandayken efekt durur (pil). Cihazda "hareketi azalt" açıksa yalnızca renkler uygulanır. Dilala modunda gül tonu korunur.
- **Hava durumu (Bugün ve Kardiyo):** Open-Meteo verisiyle koşuya uygunluk, buzlanma / fırtına / aşırı soğuk-sıcak uyarısı, kıyafet önerisi ve önümüzdeki 12 saatin en uygun saati. Kullanıcı açmadan konum istenmez; konum 1 km'ye yuvarlanır, buluta yedeklenmez (oly2_weather).
- **Ev kardiyosu:** 40 sn çalış / 20 sn dinlen, üç program (10-15 dk). Seans geçmişe, haftalık hedefe ve kaloriye işlenir.
- **Kış meydan okumaları:** Aralık–Şubat; tamamlanınca profilde kalıcı "Mevsim rozeti" (oly2_season_badges).
- Android: konum izni manifest'e eklendi (hava durumu ve GPS kardiyo için gerekli).
- Teknik: altın tonları `--o2-gold-rgb` değişkenine bağlandı, grafikler `O2.accent()` kullanıyor.

# Akademi: başvuru ve mülakat takvimi, mülakat raporu (2026-12-25)
- **Takvim (js/51, data/sinav-takvimi.json):** TSK, Jandarma ve Polis için ayrı ayrı; geçmiş dönemler, açıklanan tarihler ve tahminler kronolojik. Her tarihin kaynağı (Resmi / Basın) bağlantılı. Açıklanmamış aşama, geçmiş dönemlerin aynı aşamasının ortalamasıyla tahmin edilir ve "Tahmin" olarak işaretlenir. Kullanıcının girdiği tarih her zaman önceliklidir.
- **Mülakat raporu (js/52):** Mekik, şınav, 400 m ya da parkurda başlangıç / şimdi / hedef / kalan fark, fiziki test gününe tahmin, haftalık gereken gelişim, kilo, antrenman, mülakat kartları, belgeler ve öncelikler. Uygulama içinde, e-postayla (istenirse her hafta) ve PDF olarak. Ayarlar: oly2_academy.report.
- **Resmi Jandarma parkur tablosu:** 2026 ASEM ve JAMYO kılavuzlarına göre erkek 40 sn = 100, 56 sn = 60 (baraj); kadın 45 sn = 100, 61 sn = 60. Eski tahmini baraj (48/53 sn) kaldırıldı. VKİ aralığı 17-27,4. Polis değerleri değişmedi (resmi tabloya ulaşılamadı).
- Yeni hedefler: TSK Muvazzaf Astsubay, Jandarma Muvazzaf Astsubay (ASEM).
- Takvimi güncellemek için yalnızca data/sinav-takvimi.json düzenlenir.

# Akademi: hedefe özel mülakat soru bankası (2026-12-25)
- **js/53-olympus2-sorular.js:** 222 soru ve cevap. Her hedef (TSK: astsubay, subay, uzman, sözleşmeli er, MSÜ · Jandarma: ASEM, JAMYO, subay, uzman · Polis: POMEM, PMYO, PAEM) kendi destesini görür: ortak + kurum + hedefe özel.
- Konu konu çalışma ve ilerleme (Kişisel, Durum, Kurum, Mevzuat, Tarih, Güncel, Genel kültür), "Hedefine özel" ve "Sık sorulanlar", aranabilir soru listesi, "Dikkat" notları, kendi cevabını kaydetme (oly2_academy.mine), "Nasıl puanlanır?" ekranı.
- Prova gerçek mülakat akışında: motivasyon → kurum/mevzuat → durum → tarih → güncel. AI komisyon hedefin sorularını ve ölçütlerini kullanır. Rütbe testi kuruma özel.
- Düzeltmeler: astsubay rütbelerine Kıdemli Çavuş eklendi, JÖAK açılımı, G8 → G7, Mudanya ve Anayasa kartları, 15 tekrar silindi, TSK/Jandarma destesinden polisliğe özel kartlar çıkarıldı.
- "Sık sorulan": aday anlatımları ve hazırlık kaynakları; resmi soru listesi yayımlanmıyor. Görevdeki isimler PEOPLE ve ASOF ile birlikte güncellenir.
