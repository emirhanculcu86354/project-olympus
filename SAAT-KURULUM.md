# Olympus'u Huawei Watch GT 4'e yükleme

**Önce oku:** Huawei, iPhone'dan saate kişisel uygulama yüklemeyi resmî olarak desteklemiyor. Aşağıdaki yol, Huawei ile ilgisi olmayan açık kaynaklı **HuaSideload** uygulamasını kullanır. GT 4'e özel saat yüzü yüklendiği bildirilmiş, ama uygulama yüklendiğine dair kayıt yok. Saatin Huawei Health bağlantısı kopabilir; yanlış ayarda saat sıfırlanabilir. Başlamadan önce Huawei Health'te verilerin eşitlendiğinden emin ol.

## 1. Hazırlık (bilgisayar)
1. Java 17 kur: https://adoptium.net
2. `olympus-saat.zip` dosyasını bir klasöre çıkar.
3. `1-anahtar-olustur.bat` dosyasına çift tıkla, bir şifre belirle. `olympus.p12` ve `olympus.csr` oluşur. `.p12` dosyasını ve şifreyi sakla, kimseyle paylaşma.

## 2. Saatin kimliğini (UDID) öğren
1. HuaSideload'un IPA dosyasını [kendi sayfasından](https://github.com/burak4arslan/huawei-watch-sideload-ios/releases) indir, Sideloadly ile iPhone'a kur.
2. iPhone'da Huawei Health'i uygulama değiştiriciden kapat, HuaSideload'da saati eşleştir. Hesap kimliği istenirse uygulamanın kendi açıklamasını izle; **boş ya da yanlış kimlik saati sıfırlayabilir**.
3. **Watch** sekmesindeki UDID'yi kopyala.

## 3. Huawei geliştirici hesabı
https://developer.huawei.com adresinde ücretsiz hesap aç (kimlik doğrulaması istenebilir), sonra AppGallery Connect'te sırayla:
1. **Certificates → New:** tür *Debug*, `olympus.csr` dosyasını yükle, inen dosyayı `olympus.cer` diye kaydet.
2. **Devices → Add:** tür *Sports watch*, UDID'yi yapıştır.
3. **My projects → Add app:** HarmonyOS, Sports watch, paket adı `com.project.olympus.saat`.
4. **Profiles → Add:** tür *Debug*, bu sertifika ve saat. İnen dosyayı `olympus.p7b` diye kaydet.

Menü adları zamanla değişebilir.

## 4. İmzala ve yükle
1. `olympus.cer` ve `olympus.p7b` dosyalarını aynı klasöre koy, `2-imzala.bat` dosyasına çift tıkla. `Olympus-Saat.bin` oluşur.
2. Dosyayı iCloud Drive ile iPhone'a aktar.
3. HuaSideload → **Install** → **Install from Files (.bin)** → `Olympus-Saat.bin`.

Hata 103, %10 civarında: UDID, paket adı ya da sertifika uyuşmuyor. %50'den sonra: paket içeriği reddedildi, bana yaz.

## Kullanım
- Yukarı/aşağı kaydır: antrenman, su, mülakat. Sağa kaydır: geri veya çık.
- **Faz** yazısına dokununca faz, oklarla gün değişir. Gün her gün kendiliğinden ilerler.
- Antrenman sonunda **Aktar** → karekodu iPhone kamerasıyla okut → Olympus'ta **Kaydet** → saatte **Aktarıldı**.
