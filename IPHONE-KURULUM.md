# Olympus'u iPhone'a uygulama olarak kurma (ücretsiz, Windows)

## Bir kez yapılacaklar
1. **PWA'da yedek al:** Ayarlar → Veri & yedek → **Şimdi yedekle**. "Tüm verilerin bulutta" yazısını gör. İstersen **Dosyaya aktar** ile bir kopya daha al.
2. **Windows'a kur:** [Sideloadly](https://sideloadly.io) ve Apple'ın iTunes ile iCloud programları. Sideloadly, bunların Microsoft Store sürümü yerine Apple'ın sitesindeki sürümünü ister; indirme bağlantıları kendi sayfasında.
3. **Apple hesabı:** Kendi hesabını ya da bu iş için açacağın ayrı bir hesabı kullanabilirsin. Şifreyi yalnızca Sideloadly'ye yaz.

## Kurulum
1. iPhone'u kabloyla bağla, telefonda **Bu Bilgisayara Güven**'e dokun.
2. `Olympus.ipa` dosyasını Sideloadly'ye sürükle, Apple hesabını yaz, **Start**'a bas.
3. iPhone'da: Ayarlar → Genel → VPN ve Aygıt Yönetimi → hesabın → **Güven**.
4. Ayarlar → Gizlilik ve Güvenlik → **Geliştirici Modu**'nu aç; telefon yeniden başlar. (Bu seçenek ilk kurulumdan sonra görünür.)
5. Olympus'u aç ve PWA'daki hesabınla giriş yap. Verilerin buluttan gelir.

`Olympus.ipa` kurulurken hata çıkarsa `Olympus-widgetsiz.ipa` dosyasını dene. Tek farkı widget ve canlı sayacın olmamasıdır.

## Google ile giriş yapıyorsan
Google, uygulama içi pencerede girişe izin vermiyor. Giriş ekranında aynı e-postanı yaz, **Şifre belirleme bağlantısı gönder**'e dokun, gelen e-postadan şifre belirle, sonra e-posta ve şifreyle gir.

## 7 günde bir
Ücretsiz hesapla kurulan uygulama 7 gün sonra açılmaz. Aynı dosyayı **aynı Apple hesabıyla** yeniden kur; uygulamayı silme, veriler yerinde kalır.

## Saat (Huawei Watch GT 4)
- **Bildirimler:** Huawei Health → saat → Bildirimler bölümünden Olympus'u aç.
- **Sağlık verileri:** Huawei Health'te Apple Sağlık'a veri paylaşımını aç. Sonra Olympus → Ayarlar → **Apple Sağlık** ekranındaki kestirme adımlarını uygula.

## iPhone özellikleri
Olympus → Ayarlar → **iPhone özellikleri**: Face ID kilidi, canlı sayaç, widget ve Siri açıklamaları.

- **Koşu:** İlk koşuda konum izni için *Uygulamayı Kullanırken* seç. Ekranı kilitleyebilirsin; uygulamayı yukarı kaydırıp kapatma.

## Yeni sürüm üretme
GitHub → Actions → **iPhone uygulaması** → son çalışma → `olympus-iphone`.
