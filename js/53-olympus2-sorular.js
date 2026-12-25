// Olympus Akademi — Sözlü mülakat soru bankası (hedefe göre)
// Kart: [konu, soru, cevap, { r: 1 → aday anlatımlarında ya da hazırlık kaynaklarında geçen soru/konu, t: dikkat notu }]
// Bir hedefin destesi = common + kurumun ortak kartları + hedefin kendi kartları (js/38 questions()).
// Görevdeki isimler ve güncel gelişmeler zamanla değişir: ASOF ve PEOPLE birlikte güncellenmeli.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const ASOF = 'Aralık 2026';
    const PEOPLE = {
        msb: 'Yaşar Güler', gnkur: 'Orgeneral Selçuk Bayraktaroğlu', kara: 'Orgeneral Metin Tokel',
        deniz: 'Oramiral Ercüment Tatlıoğlu', hava: 'Orgeneral Rafet Dalkıran', icisleri: 'Mustafa Çiftçi',
        jandarma: 'Orgeneral Ali Çardakcı', emniyet: 'Ali Fidan', sahil: 'Koramiral Ahmet Kendir'
    };
    const check = `${ASOF} itibarıyla. Mülakattan önceki gün resmi siteden kontrol et.`;
    const RUTBE_SUBAY = 'Asteğmen, Teğmen, Üsteğmen, Yüzbaşı, Binbaşı, Yarbay, Albay, Tuğgeneral, Tümgeneral, Korgeneral, Orgeneral.';
    const RUTBE_ASTSUBAY = 'Astsubay Çavuş, Astsubay Kıdemli Çavuş, Astsubay Üstçavuş, Astsubay Kıdemli Üstçavuş, Astsubay Başçavuş, Astsubay Kıdemli Başçavuş.';

    const BANK = {
        // ==========================================
        // 👤 HERKES
        // ==========================================
        common: [
            ['Kişisel', 'Kendinizi kısaca tanıtır mısınız?', '1-1,5 dakikada: ad, yaş, memleket, eğitim, spor geçmişi ve bu mesleğe neden yöneldiğin. Ezber değil, net ve dik duruşla; sonunda hedefini tek cümleyle söyle.', { r: 1, t: 'Dosyandaki bilgileri tekrar etmekle yetinme. Komisyon takip sorusunu söylediklerinden seçer; ayrıntısını bilmediğin şeyi söyleme.' }],
            ['Kişisel', 'Sizi neden seçelim?', 'Fiziki hazırlığın, disiplinin, takım çalışması örneğin ve öğrenmeye açıklığın. Bir somut başarı örneği ver (spor, okul, iş).'],
            ['Kişisel', 'Güçlü ve zayıf yönleriniz nelerdir?', 'Güçlü: mesleğe uygun 2 özellik + örnek. Zayıf: gerçek ama kritik olmayan bir yön ve onu geliştirmek için ne yaptığın.', { t: '"Mükemmeliyetçiyim" gibi kalıplar inandırıcı değil. Geliştirdiğin gerçek bir yön seç.' }],
            ['Kişisel', 'Stresle nasıl başa çıkarsınız?', 'Spor, planlı çalışma, nefes ve sakin kalma. Baskı altında doğru karar verdiğin bir örnek anlat.'],
            ['Kişisel', 'Ailenizden uzakta, zor şartlarda görev yapabilir misiniz?', 'Evet; tayin ve zorlu bölgeler mesleğin doğası. Bunu bilerek başvurduğunu, ailenle konuştuğunu ve hazır olduğunu sakin bir dille belirt.', { r: 1 }],
            ['Kişisel', 'Boş zamanlarınızda ne yaparsınız?', 'Düzenli spor, kitap, gönüllülük. Mesleğe katkı sağlayan alışkanlıkları öne çıkar; söylediğin hobinin ayrıntısını bil.'],
            ['Kişisel', 'Son okuduğunuz kitap hangisi?', 'Gerçekten okuduğun bir kitabı söyle; yazarını, konusunu ve sana kattığı bir fikri kısaca anlat.', { r: 1, t: 'Takip sorusu çok gelir: yazarı kim, ana karakter kim, ne öğrendin? Mülakattan önce bir kitabı gerçekten bitir.' }],
            ['Kişisel', 'Örnek aldığınız üç lider veya komutan kimdir, neden?', 'Mustafa Kemal Atatürk ile başla, ardından iki isim daha seç (ör. Fatih Sultan Mehmet, Kâzım Karabekir, Fevzi Çakmak). Her biri için bir özellik ve bir olay söyle.', { r: 1, t: 'İsim saymak yetmez; "neden" kısmı puan getirir.' }],
            ['Kişisel', 'Memleketiniz ve okuduğunuz şehir hakkında ne biliyorsunuz?', 'Düşman işgalinden kurtuluş tarihi, yetiştirdiği önemli kişiler, ekonomisi, komşu illeri ve tarihi yerleri. Örnek: Kahramanmaraş 12 Şubat 1920, Şanlıurfa 11 Nisan 1920, Gaziantep 25 Aralık 1921.', { r: 1, t: 'Kendi ilin ve üniversite okuduğun il için bir sayfa not hazırla.' }],
            ['Kişisel', 'Ailenizde bu mesleği yapan var mı? Sizi etkiledi mi?', 'Dürüstçe söyle. Varsa ondan ne öğrendiğini, kararın yine de sana ait olduğunu anlat; yoksa mesleği nasıl araştırdığını anlat.', { r: 1, t: 'Torpil imasından ve komisyondan birini tanıdığını söylemekten kaçın.' }],
            ['Kişisel', 'Beş yıl sonra kendinizi nerede görüyorsunuz?', 'Mesleğinde tecrübe kazanmış, eğitimlerini tamamlamış, kurumuna değer katan biri olarak. Uzmanlaşmak istediğin bir alan söyleyebilirsin.'],
            ['Kişisel', 'Hiç yalan söylediniz mi?', 'Dürüst ol: herkes hata yapabilir; önemli olan doğruluğu ilke edinmek. Mesleğin temeli güven ve dürüstlüktür.'],
            ['Kişisel', 'Bu yıl kazanamazsanız ne yaparsınız?', 'Eksiklerimi belirler, fiziki ve bilgi yönünden çalışır, şartlarım uygun olduğu sürece yeniden başvururum. Kararlılığını göster; kırgınlık belirtme.'],

            ['Durum', 'Amiriniz suç teşkil eden bir emir verirse ne yaparsınız?', 'Anayasa md. 137: Konusu suç teşkil eden emir hiçbir surette yerine getirilmez; yerine getiren sorumluluktan kurtulamaz. Durumu saygı çerçevesinde hatırlatır, gerekirse üst makama bildiririm.', { r: 1, t: 'Hoşuna gitmeyen emir ile konusu suç olan emir farklıdır. İlkini yaparsın, ikincisini yapamazsın.' }],
            ['Durum', 'Takım arkadaşınız kural ihlali yaparsa ne yaparsınız?', 'Önce uyarırım; ihlal sürer ya da ciddi ise disiplin ve hukuk gereği amirime bildiririm. Arkadaşlık, görev ve hukukun önüne geçmez.'],
            ['Durum', 'Görevde bir yakınınızın suç işlediğini öğrenirseniz ne yaparsınız?', 'Kanun herkese eşit uygulanır. Durumu amirime bildirir, tarafsızlık için o olayda görev almamayı talep ederim. Suçu bilip bildirmemek kamu görevlisi için ayrıca suçtur (TCK md. 279).', { r: 1 }],
            ['Durum', 'Yaptığınız bir hatanın sorumluluğu başkasına yüklendi. Ne yaparsınız?', 'Hemen amirime gidip hatanın bana ait olduğunu söyler, sonucunu üstlenir ve düzeltmek için ne yapacağımı anlatırım. Dürüstlük ve güven, ceza almamaktan önemlidir.'],

            ['Tarih', 'Cumhuriyet ne zaman ilan edildi, Ankara ne zaman başkent oldu?', 'Ankara 13 Ekim 1923\'te başkent oldu; Cumhuriyet 29 Ekim 1923\'te ilan edildi. TBMM ise 23 Nisan 1920\'de açıldı.', { r: 1 }],
            ['Tarih', 'Atatürk ilkelerini sayıp birini açıklayınız.', 'Cumhuriyetçilik, Milliyetçilik, Halkçılık, Devletçilik, Laiklik, İnkılapçılık. Örneğin laiklik: devletin din kurallarına göre yönetilmemesi ve herkesin inanç özgürlüğünün güvence altında olmasıdır.', { r: 1 }],
            ['Tarih', 'Nutuk nedir, hangi dönemi anlatır?', 'Atatürk\'ün 15-20 Ekim 1927\'de okuduğu, 1919\'da Samsun\'a çıkışından 1927\'ye kadar Milli Mücadele ve Cumhuriyet\'in kuruluşunu anlatan eseridir. "Gençliğe Hitabe" ile biter.', { r: 1 }],
            ['Tarih', 'Çanakkale Savaşı\'nı ve önemini anlatınız.', 'Deniz zaferi 18 Mart 1915; kara savaşları 25 Nisan 1915\'te başladı, düşman 9 Ocak 1916\'da tamamen çekildi. İtilaf Devletleri Boğaz\'ı geçemedi, Rusya\'ya yardım ulaşmadı, savaş uzadı ve Mustafa Kemal\'in askerî dehası tanındı.', { r: 1 }],
            ['Tarih', 'Kurtuluş Savaşı\'nın Batı Cephesi muharebelerini sırayla sayınız.', 'I. İnönü (Ocak 1921), II. İnönü (Mart-Nisan 1921), Kütahya-Eskişehir (Temmuz 1921), Sakarya (23 Ağustos-13 Eylül 1921), Büyük Taarruz (26 Ağustos 1922) ve Başkomutanlık Meydan Muharebesi (30 Ağustos 1922). İzmir 9 Eylül 1922\'de kurtuldu.'],
            ['Tarih', 'İstiklal Marşı hakkında bilgi veriniz.', 'Sözleri Mehmet Akif Ersoy\'a, bestesi Osman Zeki Üngör\'e aittir. 12 Mart 1921\'de TBMM\'de kabul edildi. 10 kıta, 41 dizedir. Şair, şiiri Kahraman Ordumuza ithaf etmiştir.', { r: 1, t: 'Kıtaları ezbere okuman ya da bir dizeyi açıklaman istenebilir.' }],
            ['Tarih', 'Lozan Barış Antlaşması\'nın önemi nedir?', '24 Temmuz 1923\'te imzalandı. Yeni Türk devletinin bağımsızlığı uluslararası alanda tanındı, sınırların büyük bölümü belirlendi ve kapitülasyonlar kaldırıldı. Heyetin başında İsmet Paşa vardı.', { r: 1 }],
            ['Tarih', 'Dört halife kimlerdir?', 'Hz. Ebubekir, Hz. Ömer, Hz. Osman ve Hz. Ali.', { r: 1 }],

            ['Güncel', 'Türkiye\'nin güvenliğini tehdit eden başlıca unsurlar nelerdir?', 'Terör örgütleri, düzensiz göç, siber saldırılar, organize suç ve uyuşturucu, sınırlarımızdaki istikrarsızlık ve bölgesel çatışmalar. Birini seçip kurumunun buna karşı ne yaptığını söyle.', { r: 1 }],
            ['Güncel', '15 Temmuz 2016\'da ne oldu?', 'FETÖ\'nün darbe girişimi; milletin ve güvenlik güçlerinin direnişiyle bastırıldı. 15 Temmuz "Demokrasi ve Millî Birlik Günü" olarak anılır.', { r: 1 }],
            ['Güncel', 'FETÖ nedir, nasıl örgütlenmiştir?', 'Fetullahçı Terör Örgütü. Eğitim ve yardım görüntüsü altında devlet kurumlarına gizlice yerleşmiş, 15 Temmuz 2016 darbe girişimini yapmıştır. Hücre tipi yapılanma, gizlilik ve örgüt talimatına bağlılık temel özellikleridir.', { r: 1 }],
            ['Güncel', '"Terörsüz Türkiye" süreci nedir?', 'Terör örgütü PKK\'nın feshi ve silah bırakmasıyla terörün sona ermesini hedefleyen süreçtir. Ağustos 2026\'da 7595 sayılı Kanun kabul edildi; uygulanması, örgütün varlığına son verdiğinin MGK kararıyla teyidine bağlandı.', { t: `${ASOF} itibarıyla. Siyasi yorum yapma; bilgiyi ver, devletin terörle mücadelesindeki kararlılığını vurgula.` }],
            ['Güncel', 'Sosyal medyayı nasıl kullanıyorsunuz? Bir kamu görevlisi neye dikkat etmeli?', 'Sınırlı ve dikkatli kullandığını söyle. Görev yeri, personel, belge ve üniformalı görüntü paylaşılmaz; siyasi tartışmaya girilmez, doğrulanmamış bilgi yayılmaz.', { t: 'Hesaplarını mülakattan önce gözden geçir; söylediğinle paylaştığın çelişmesin.' }],

            ['Genel kültür', 'Türkiye\'nin komşuları hangileridir?', 'Yunanistan, Bulgaristan, Gürcistan, Ermenistan, Azerbaycan (Nahçıvan), İran, Irak ve Suriye. En uzun kara sınırımız Suriye, en kısası Nahçıvan iledir.', { r: 1, t: 'Haritada saat yönünde say; hangi ilin hangi ülkeye sınırı olduğu da sorulabilir.' }],
            ['Genel kültür', 'Kuvvetler ayrılığını açıklayınız.', 'Yasama TBMM\'ye, yürütme Cumhurbaşkanına, yargı bağımsız ve tarafsız mahkemelere aittir. Amaç gücün tek elde toplanmasını önlemektir.'],
            ['Genel kültür', 'Demokrasi nedir, neden önemlidir?', 'Egemenliğin millete ait olduğu, yöneticilerin serbest seçimle belirlendiği yönetim biçimidir. Hukukun üstünlüğünü, insan haklarını ve farklı görüşlerin bir arada yaşamasını güvence altına alır.', { r: 1 }],
            ['Genel kültür', 'Temel yaşam desteği nasıl uygulanır?', 'Önce çevre güvenliği, sonra bilinç ve solunum kontrolü, 112\'yi arama. Yetişkinde solunum yoksa göğsün ortasına 30 bası ve 2 soluk; bası hızı dakikada 100-120, derinlik yaklaşık 5 cm.', { r: 1 }]
        ],

        // ==========================================
        // 🎖️ TSK (ortak)
        // ==========================================
        tsk: [
            ['Kurum', 'TSK\'nın kuvvet komutanlıkları hangileridir?', 'Kara Kuvvetleri, Deniz Kuvvetleri ve Hava Kuvvetleri Komutanlığı. (Jandarma ve Sahil Güvenlik 2016\'dan beri İçişleri Bakanlığına bağlıdır.)', { r: 1 }],
            ['Kurum', 'Millî Savunma Bakanı, Genelkurmay Başkanı ve kuvvet komutanları kimlerdir?', `Bakan ${PEOPLE.msb}; Genelkurmay Başkanı ${PEOPLE.gnkur}; Kara: ${PEOPLE.kara}; Deniz: ${PEOPLE.deniz}; Hava: ${PEOPLE.hava}.`, { r: 1, t: check }],
            ['Kurum', 'Genelkurmay Başkanlığı hangi bakanlığa bağlıdır?', '2018\'den bu yana Millî Savunma Bakanlığına bağlıdır. Kuvvet komutanlıkları da Bakanlığa bağlıdır.'],
            ['Kurum', 'Başkomutanlık kime aittir?', 'Anayasa md. 117: Başkomutanlık TBMM\'nin manevi varlığından ayrılamaz ve Cumhurbaşkanı tarafından temsil olunur.'],
            ['Kurum', 'Kara, Deniz ve Hava Kuvvetlerinin kuruluş tarihleri nelerdir?', 'Kara: MÖ 209 (Mete Han\'ın düzenli ordusu). Deniz: 1081 (Çaka Bey\'in donanması). Hava: 1911.'],
            ['Kurum', 'Millî Savunma Üniversitesi ne zaman kuruldu, hangi okullar bağlıdır?', '2016\'da kuruldu. Kara, Deniz ve Hava Harp Okulları ile Astsubay Meslek Yüksekokulları ve enstitüler bağlıdır.'],
            ['Kurum', 'Subay rütbelerini sırayla sayınız.', `${RUTBE_SUBAY} Deniz Kuvvetlerinde general yerine amiral kullanılır: Tuğamiral, Tümamiral, Koramiral, Oramiral.`, { r: 1 }],
            ['Kurum', 'Astsubay rütbelerini sayınız.', RUTBE_ASTSUBAY, { r: 1 }],
            ['Kurum', 'Birlik büyüklüklerini küçükten büyüğe sıralayınız.', 'Manga, Takım, Bölük, Tabur, Alay, Tugay, Tümen, Kolordu, Ordu.'],
            ['Kurum', 'Askerlik mesleğinin temel değerleri nelerdir?', 'Vatan sevgisi, disiplin, itaat, emir-komuta, fedakârlık, cesaret, dürüstlük ve silah arkadaşlığı.'],
            ['Kurum', '"Mehmetçik" kimdir?', 'Türk askerine verilen sevgi dolu addır; Çanakkale\'den bu yana kahramanlığın simgesidir.'],

            ['Mevzuat', 'TSK\'nın görevi nedir?', '211 sayılı Kanun md. 35: Yurt dışından gelecek tehdit ve tehlikelere karşı Türk vatanını savunmak, caydırıcı askerî gücü korumak ve geliştirmek, TBMM kararıyla yurt dışında verilen görevleri yapmak ve uluslararası barışa yardımcı olmak.'],
            ['Mevzuat', 'Disiplin nedir?', '211 sayılı Kanun\'a göre kanunlara, nizamlara ve amirlere mutlak itaat ile astın ve üstün hukukuna riayettir. Askerliğin temelidir.', { r: 1, t: '"Disiplin korku değildir; kimse görmezken de doğru olanı yapmaktır" gibi kendi cümleni ekle.' }],
            ['Mevzuat', 'Amir ile üst arasındaki fark nedir?', 'Amir, makam ve memuriyet itibarıyla emir verme yetkisi olandır. Üst, rütbe ya da kıdemce büyük olandır. Her üst, amir değildir.'],
            ['Mevzuat', 'Askerliği düzenleyen temel kanunları sayınız.', '211 sayılı TSK İç Hizmet Kanunu, 926 sayılı TSK Personel Kanunu, 1632 sayılı Askerî Ceza Kanunu, 6413 sayılı TSK Disiplin Kanunu, 7179 sayılı Askeralma Kanunu.'],
            ['Mevzuat', 'TSK personeline hangi disiplin cezaları verilebilir?', '6413 sayılı Kanun\'a göre uyarma ve kınamadan hizmete kısıtlama, aylıktan kesme, hizmet yerini terk etmeme ve en ağırı olan Silahlı Kuvvetlerden ayırma cezasına kadar uzanır.'],
            ['Mevzuat', 'Yurt dışına asker gönderme yetkisi kimdedir?', 'Anayasa md. 92\'ye göre savaş ilanına ve Türk Silahlı Kuvvetlerinin yabancı ülkelere gönderilmesine izin verme yetkisi TBMM\'nindir. Buna günlük dilde "tezkere" denir.'],

            ['Durum', 'Komutanınızın emrini yanlış buluyorsanız ne yaparsınız?', 'Konusu suç değilse emri zamanında yerine getiririm. Uygun zamanda ve saygıyla görüşümü arz ederim. Konusu suç teşkil ediyorsa yerine getirmem ve üst amire bildiririm.', { r: 1 }],
            ['Durum', 'Savaşta hayatınızı kaybetme riskini kabul ediyor musunuz?', 'Evet. Bu mesleği seçerken bu riski biliyorum. Görevim vatanı savunmak; iyi eğitim ve disiplin hem beni hem arkadaşlarımı korur.', { r: 1, t: 'Kısa ve sakin cevap ver. Hamaset ya da tereddüt, ikisi de puan kaybettirir.' }],
            ['Durum', 'Operasyonda karşınıza siviller çıkarsa ateş eder misiniz?', 'Hayır. Sivil halk korunur ve hedef alınmaz. Ateş, angajman kurallarına ve emre göre yalnızca meşru hedefe açılır. Sivilleri güvenli alana yönlendirir, durumu amirime bildiririm.', { r: 1, t: 'Bu soru baskı altında hukuk bilgini ölçer. "Emir gelirse ederim" deme; sivile ateş emri konusu suç olan emirdir.' }],
            ['Durum', 'Nöbetteyken bir arkadaşınız uyuyor, ne yaparsınız?', 'Hemen uyandırır, nöbet güvenliğini sağlar ve durumu nöbetçi amirine bildiririm. Nöbette uyumak birliğin canını tehlikeye atar.'],
            ['Durum', 'Birliğinizde iki asker kavga ediyor, nasıl davranırsınız?', 'Önce ayırır ve silah ile sağlık güvenliğini sağlarım. İki tarafı ayrı ayrı dinler, amirime rapor ederim. Taraf tutmam, olayı saklamam.'],

            ['Tarih', '"Ordular! İlk hedefiniz Akdeniz\'dir. İleri!" emri ne zaman verildi?', 'Başkomutanlık Meydan Muharebesi\'nin ardından, 1 Eylül 1922\'de Mustafa Kemal Atatürk tarafından.'],
            ['Tarih', '30 Ağustos neyi simgeler?', '1922 Başkomutanlık Meydan Muharebesi zaferini; 30 Ağustos Zafer Bayramı ve Türk Silahlı Kuvvetleri Günü olarak kutlanır.'],
            ['Tarih', 'Atatürk\'ün askerî hayatını özetler misiniz?', '1899\'da Harp Okuluna girdi, 1902\'de teğmen, 1905\'te kurmay yüzbaşı oldu. Trablusgarp, Çanakkale, Kafkas ve Suriye cephelerinde savaştı. 5 Ağustos 1921\'de Başkomutan oldu, Sakarya\'dan sonra Mareşal rütbesi ve Gazi unvanı aldı.', { r: 1 }],
            ['Tarih', 'Sakarya Meydan Muharebesi\'nin önemi nedir?', '23 Ağustos-13 Eylül 1921\'de 22 gün 22 gece sürdü. Türk ordusu savunmadan taarruza geçme gücünü kazandı. "Hattı müdafaa yoktur, sathı müdafaa vardır; o satıh bütün vatandır" emri burada verildi.'],
            ['Tarih', 'Kıbrıs Barış Harekâtı ne zaman ve neden yapıldı?', '20 Temmuz 1974\'te başladı, ikinci harekât 14 Ağustos\'ta yapıldı. Yunanistan destekli darbe ve Kıbrıs Türklerine yönelik saldırılar üzerine, Türkiye 1960 Garanti Antlaşması\'ndan doğan hakkını kullandı.', { r: 1 }],
            ['Tarih', 'Türk ordusu Kore Savaşı\'na neden katıldı?', '1950\'de Birleşmiş Milletler çağrısıyla tugay gönderildi. Kunuri muharebeleriyle tanındı. Katılım, Türkiye\'nin 1952\'de NATO\'ya üye olmasında etkili oldu.'],

            ['Güncel', 'NATO nedir, Türkiye ne zaman üye oldu?', '4 Nisan 1949\'da kurulan ortak savunma ittifakıdır. Türkiye 18 Şubat 1952\'de üye oldu. 5. maddeye göre bir üyeye saldırı hepsine yapılmış sayılır. 32 üyesi var; 2026 zirvesi 7-8 Temmuz\'da Ankara\'da yapıldı.', { r: 1 }],
            ['Güncel', 'TSK\'nın son yıllardaki sınır ötesi harekâtlarını sayınız.', 'Fırat Kalkanı (2016), Zeytin Dalı (2018), Barış Pınarı (2019), Bahar Kalkanı (2020) ve Irak\'ın kuzeyindeki Pençe serisi harekâtlar.'],
            ['Güncel', 'Türkiye Libya\'ya neden asker gönderdi?', 'BM\'nin tanıdığı Libya hükümetinin daveti üzerine, 2 Ocak 2020\'de TBMM\'nin kabul ettiği tezkereyle. Kasım 2019\'da imzalanan güvenlik ve deniz yetki alanları mutabakatları da bu iş birliğinin temelidir.', { r: 1 }],
            ['Güncel', 'Yerli ve millî savunma ürünlerimizden örnek veriniz.', 'Hava: Bayraktar TB2, AKINCI, KIZILELMA, ANKA, HÜRJET, KAAN (ilk uçuş 21 Şubat 2024). Kara: ALTAY tankı. Deniz: TCG Anadolu, MİLGEM korvetleri. Hava savunma: HİSAR, SİPER ve bunları birleştiren Çelik Kubbe.', { t: 'Başvurduğun kuvvetin ürünlerinden birini iyi öğren: ne işe yarar, kim üretiyor, hangi aşamada?' }],
            ['Güncel', '"Mavi Vatan" ne demektir?', 'Türkiye\'nin Karadeniz, Ege ve Doğu Akdeniz\'deki deniz yetki alanlarını ve buralardaki hak ve çıkarlarını ifade eden kavramdır.'],
            ['Güncel', 'Montrö Boğazlar Sözleşmesi neden önemlidir?', '20 Temmuz 1936\'da imzalandı. Boğazların denetimini Türkiye\'ye verdi ve savaş gemilerinin geçişini kurala bağladı. Türkiye, Rusya-Ukrayna savaşında bu yetkiyi kullanarak savaşan tarafların gemilerine geçişi sınırladı.'],
            ['Güncel', 'Hibrit savaş nedir?', 'Askerî gücün siber saldırı, dezenformasyon, ekonomik baskı ve vekil güçlerle birlikte kullanılmasıdır. Amaç çoğu zaman açık savaş ilan etmeden sonuç almaktır.']
        ],
        astsubay: [
            ['Kişisel', 'Neden astsubay olmak istiyorsunuz?', 'Somut bir başlangıç anlat (aile, yaşadığın bir olay, askerlik tecrüben). Sonra astsubaya özgü kısmı ekle: birliğin içinde olmak, uzmanlık kazanmak, askeri yetiştirmek. Son cümlede hizmet isteğini söyle.', { r: 1, t: 'En kritik soru. "Maaş", "iş garantisi" ya da "subay olamadım" deme. "Neden subay değil?" takip sorusuna hazır ol.' }],
            ['Kişisel', 'Neden subaylık değil de astsubaylık?', 'Astsubaylığı ikinci tercih gibi anlatma. Sahada personelle iç içe olmayı, teknik uzmanlığı ve birliğin sürekliliğini sağlamayı özellikle istediğini söyle.', { r: 1 }],
            ['Kişisel', 'Bölümünüz astsubaylıkta ne işinize yarayacak?', 'Mezun olduğun bölümü başvurduğun sınıfla eşleştir. Örnek: elektronik → muhabere ve radar, makine → bakım, sağlık → sıhhiye, spor → eğitim. Bir ders ya da proje örneği ver.'],
            ['Kişisel', 'Hangi kuvveti ve sınıfı neden tercih ettiniz?', 'Kuvvetin görevini, sınıfın yaptığı işi ve kendi becerinle bağını söyle. "Fark etmez" yerine sıralamanı gerekçesiyle anlat; nereye verilirsen görev yapacağını da ekle.'],
            ['Kurum', 'Astsubayın ordudaki görevi nedir?', 'Subay ile erbaş ve erler arasındaki bağdır. Emirlerin uygulanmasını sağlar, personeli eğitir ve denetler, silah ve malzemenin bakımını yürütür. Uzmanlığı ve tecrübesiyle birliğin sürekliliğini taşır.'],
            ['Kurum', 'Astsubay ile uzman erbaş arasındaki fark nedir?', 'Astsubay 926 sayılı Kanun\'a tabi muvazzaf personeldir ve komuta ile yönetim görevi üstlenir. Uzman erbaş 3269 sayılı Kanun\'a göre sözleşmeli çalışır, belirli bir uzmanlık görevini yürütür.'],
            ['Kurum', 'Astsubay Meslek Yüksekokulları nerededir?', 'Kara: Balıkesir. Deniz: Altınova (Yalova). Hava: Gaziemir (İzmir). Bando: Ankara. Hepsi Millî Savunma Üniversitesine bağlıdır.'],
            ['Kurum', 'Astsubayların subaylığa geçme imkânı var mı?', 'Evet. Kanunda belirlenen hizmet süresi, öğrenim, yaş, sicil ve sınav şartlarını sağlayan astsubaylar subaylığa geçebilir. Kesin şartlar her yılın kılavuzunda yazar.', { t: 'Bunu asıl hedefin gibi sunma; önce iyi bir astsubay olmak istediğini belirt.' }],
            ['Durum', 'Sizden yaşça büyük ve tecrübeli uzman erbaşlara nasıl komuta edersiniz?', 'Tecrübelerine saygı duyar, görüşlerini alırım. Kararı ben veririm ve sorumluluğunu üstlenirim. İşi bilerek ve adil davranarak saygınlık kazanırım.', { r: 1 }],
            ['Durum', 'Emrinizdeki er evinden kötü haber aldı ve göreve odaklanamıyor. Ne yaparsınız?', 'Onu dinler, silahlı görevden geçici olarak alırım. Amirime bildirir, izin ve rehberlik desteği için girişimde bulunurum. Personelinin hâlini bilmek astsubayın görevidir.'],
            ['Durum', 'Sayımda bir mühimmatın eksik olduğunu fark ettiniz. Ne yaparsınız?', 'Bölgeyi emniyete alır, hemen amirime bildiririm. Sayımı tekrarlatır, tutanak tutarım. Eksiği kendi başıma kapatmaya çalışmam.'],
            ['Durum', 'Komutanınız ile personeliniz arasında kaldığınızda ne yaparsınız?', 'Emri personele kendi emrim gibi aktarır, uygulatırım. Personelin haklı sorununu ise uygun zamanda komutanıma arz ederim. Personelin önünde komutanı eleştirmem.'],
            ['Durum', 'Disiplin ile empati arasında nasıl denge kurarsınız?', 'Kural herkese aynı uygulanır; ama kişiyi dinler, sebebini anlarım. İyi disiplin, personelin neden uyduğunu bildiği disiplindir.', { r: 1 }]
        ],
        subay: [
            ['Kişisel', 'Neden subay olmak istiyorsunuz?', 'Liderlik ve sorumluluk alma isteğini somut bir örnekle destekle (takım kaptanlığı, proje, görev). Vatana hizmeti mesleki hedefinle bağla.', { r: 1, t: 'Rütbe ve itibar değil, sorumluluk vurgusu yap. "İnsanların canı size emanet olacak" sorusuna hazır ol.' }],
            ['Kişisel', 'Mesleğinizi sivilde yapmak varken neden ordu?', 'Eğitimini milletin savunmasında kullanmak istediğini söyle. Başvurduğun sınıfta bölümünün hangi ihtiyacı karşıladığını örnekle.', { r: 1 }],
            ['Kişisel', 'Liderlik yaptığınız bir olayı anlatınız.', 'Durum, görevin, ne yaptığın ve sonucu sırasıyla anlat (yaklaşık bir dakika). Ekibin payını teslim et, öğrendiğin dersi söyle.'],
            ['Kişisel', 'Zor bir kararı nasıl verirsiniz?', 'Bilgiyi toplar, seçenekleri ve risklerini tartar, zamanında karar verir ve sonucunu üstlenirim. Kısa bir gerçek örnek ekle.'],
            ['Kurum', 'Subayın görevi ve sorumluluğu nedir?', 'Birliğini barışta eğitmek, savaşta sevk ve idare etmek; personelinin eğitiminden, moralinden, güvenliğinden ve görevin sonucundan sorumlu olmaktır. Yetki devredilir, sorumluluk devredilmez.'],
            ['Kurum', 'Muvazzaf subay ile sözleşmeli subay arasındaki fark nedir?', 'Muvazzaf subay sürekli statüdedir ve 926 sayılı Kanun\'a tabidir. Sözleşmeli subay belirli süreli sözleşmeyle görev yapar (4678 sayılı Kanun).'],
            ['Kurum', 'Takım, bölük ve tabur komutanları genellikle hangi rütbededir?', 'Takım komutanı teğmen ya da üsteğmen, bölük komutanı yüzbaşı, tabur komutanı binbaşı ya da yarbaydır. Uygulama birliğe göre değişebilir.'],
            ['Kurum', 'Harp okullarının kuruluş yıllarını biliyor musunuz?', 'Deniz Harp Okulu 1773, Kara Harp Okulu 1834, Hava Harp Okulu 1951.'],
            ['Kurum', 'Lider ile yönetici arasındaki fark nedir?', 'Yönetici gücünü makamından alır ve işi düzenler. Lider güven kazanarak insanları ortak hedefe yöneltir. İyi subay ikisini birleştirir ve örnek olur.', { r: 1 }],
            ['Durum', 'Takım komutanısınız. Personeliniz sizden tecrübeli, nasıl otorite kurarsınız?', 'Önce işi öğrenir, astsubayımın tecrübesinden yararlanırım. Adil ve tutarlı davranır, zor işte önde olurum. Otorite rütbeyle başlar, güvenle sürer.'],
            ['Durum', 'Görev sırasında birliğinizde yaralı var, ama görev devam ediyor. Ne yaparsınız?', 'Önce emniyeti sağlatır, ilk yardımı başlatır ve tahliyeyi isterim. Kalan personelle görevi sürdürür, durumu üst komutana rapor ederim. Görev ile personel birbirinin alternatifi değildir; plan ikisini de kapsar.'],
            ['Durum', 'İki emir birbiriyle çelişiyor. Hangisini uygularsınız?', 'Zaman varsa çelişkiyi emri veren amire arz edip açıklama isterim. Zaman yoksa son verilen emri uygular ve ilk fırsatta ilgili amire bildiririm.'],
            ['Durum', 'Başarısız olan bir astınıza nasıl davranırsınız?', 'Önce nedenini bulurum: bilgi mi, istek mi, imkân mı? Eğitim ve süre verir, takip ederim. Düzelmezse disiplin yolunu adil biçimde uygularım. Uyarıyı baş başa, takdiri herkesin önünde yaparım.'],
            ['Güncel', 'Dronların savaşa etkisi hakkında ne düşünüyorsunuz?', 'Keşif ve taarruzu ucuzlattı, cepheyi sürekli görünür kıldı. Gizlenme, elektronik harp ve hava savunma her birliğin işi oldu. Türkiye hem kullanıcı hem üretici olarak öne çıktı.'],
            ['Tarih', 'Bir komutanlık örneği anlatınız.', 'Örnek: Mustafa Kemal, 25 Nisan 1915\'te 19. Tümen komutanıyken emir beklemeden 57. Alay\'ı Conkbayırı\'na sevk etti. "Ben size taarruzu emretmiyorum, ölmeyi emrediyorum" sözü bu andadır. Ders: inisiyatif ve sorumluluk.']
        ],
        uzman: [
            ['Kişisel', 'Neden uzman erbaş olmak istiyorsunuz?', 'Askerliğini nerede yaptığını, neyi sevdiğini ve hangi alanda uzmanlaşmak istediğini söyle. Sahada, birlik içinde görev yapma isteğini vurgula.', { r: 1, t: 'Mesleği yalnızca gelir kapısı gibi anlatma.' }],
            ['Kişisel', 'Askerliğinizi nerede, hangi görevle yaptınız?', 'Birliğini, şehrini, sınıfını, komutanının rütbesini ve öğrendiklerini kısa ve doğru anlat. Yapmadıysan bunu söyle, hazırlığını anlat.', { r: 1 }],
            ['Kişisel', 'Doğuda ya da sınır ötesinde görev yapar mısınız?', 'Evet, bu görevin parçası. Vatanın her yerinde görev yapmaya hazır olduğunu ve ailenin de bunu bildiğini söyle.'],
            ['Kurum', 'Uzman erbaş kimdir, rütbeleri nelerdir?', '3269 sayılı Kanun\'a göre, devamlılık isteyen teknik ve kritik görevlerde sözleşmeli çalışan personeldir. Rütbeleri uzman onbaşı ve uzman çavuştur.', { r: 1 }],
            ['Mevzuat', 'Uzman erbaşlar hangi kanuna tabidir, sözleşme süresi nedir?', '3269 sayılı Uzman Erbaş Kanunu (1986). Sözleşme iki yıldan az, beş yıldan çok olmamak üzere yapılır ve şartlar uygunsa yenilenir.', { t: 'Yaş sınırı ve süreler değişebilir; güncel ilandaki maddeye bak.' }],
            ['Kurum', 'Erbaş ve er kimdir?', 'Er, rütbesiz askerdir. Erbaş, onbaşı ve çavuş rütbesini taşıyan yükümlü askerdir. Uzman erbaş ise bu işi meslek olarak yapar.'],
            ['Kurum', 'Mangada görev dağılımı nasıldır?', 'Manga, bir manga komutanının yönettiği en küçük muharebe birliğidir. Genellikle avcı, makineli tüfek, bombaatar ve sıhhiye gibi görevlere ayrılır; sayı ve yapı birliğe göre değişir.'],
            ['Kurum', 'Silah emniyetinin temel kuralları nelerdir?', 'Her silahı dolu kabul et. Namluyu hedef dışında bir yere, özellikle insana çevirme. Ateş edene kadar parmağını tetikten uzak tut. Hedefini ve arkasını bilmeden ateş etme.'],
            ['Durum', 'Nöbette kimliğini göstermeyen biri yaklaşıyor. Ne yaparsınız?', 'Nöbet talimatına göre "Dur" ihtarı yapar, parola ve kimlik sorarım. Uymazsa siper alır, nöbetçi amirine haber veririm. Silahı talimat ve kanunun izin verdiği son aşamada kullanırım.', { r: 1 }],
            ['Durum', 'Görevden önce teçhizatınızda arıza fark ettiniz. Ne yaparsınız?', 'Göreve öyle çıkmam. Hemen amirime bildirir, değişim ya da onarım sağlarım. Küçük bir arıza sahada bütün timi riske atar.', { r: 1 }],
            ['Durum', 'Sizden genç bir astsubaydan emir almak sizi rahatsız eder mi?', 'Hayır. Emir kişiye değil makama ve rütbeye aittir. Görevimi yapar, tecrübemi onun başarısı için kullanırım.'],
            ['Kişisel', 'İleride astsubay olmak ister misiniz?', 'Şartlar oluşursa isterim; ama önce uzman erbaş olarak görevimi iyi yapmak ve tecrübe kazanmak istiyorum.']
        ],
        sozlesmeli: [
            ['Kişisel', 'Neden sözleşmeli er olmak istiyorsunuz?', 'Askerliği meslek olarak yapmak, sahada görev almak ve kendini geliştirmek istediğini söyle. Uzman erbaşlığı sonraki adım olarak anlatabilirsin.', { r: 1 }],
            ['Kişisel', 'Komando ya da sınır birliğinde görev yapmak ister misiniz?', 'Fiziki hazırlığını ve zor şartlara uyumunu örnekle anlat. Verilen her görevi kabul edeceğini belirt.'],
            ['Kişisel', 'Kurallı ve kışlada geçen bir hayata uyum sağlayabilir misiniz?', 'Evet. Düzenli yaşadığın bir dönemi örnek ver (yurt, spor kampı, vardiyalı iş). Erken kalkma, ortak yaşam ve izin kurallarını bildiğini göster.'],
            ['Mevzuat', 'Sözleşmeli erbaş ve erler hangi kanuna tabidir?', '6191 sayılı Sözleşmeli Erbaş ve Er Kanunu (2011). Süre, yenileme ve ayrılma şartları kanunda ve ilanda yazar.'],
            ['Kurum', 'Sözleşmeli er ile uzman erbaş arasındaki fark nedir?', 'Sözleşmeli er 6191 sayılı, uzman erbaş 3269 sayılı Kanun\'a tabidir. Sözleşmeli er daha çok muharebe birliklerinde görev yapar; gerekli şartları sağlarsa uzman erbaşlığa geçebilir.'],
            ['Kurum', 'Askerî selam neyi ifade eder?', 'Saygı, disiplin ve silah arkadaşlığını. Ast önce selam verir, üst karşılık verir.'],
            ['Durum', 'Komutanınız sizi haksız yere uyardı. Ne yaparsınız?', 'O anda tartışmam, "Emredersiniz" derim. Uygun zamanda izin isteyerek durumu saygıyla açıklarım. Gerekirse emir-komuta zinciri içinde müracaat hakkımı kullanırım.'],
            ['Durum', 'Uzun yürüyüşte bir arkadaşınız geride kaldı. Ne yaparsınız?', 'Tim komutanına bildirir, yükünü paylaşır ve onu yalnız bırakmam. Birlik en yavaşıyla birlikte hedefe varır.'],
            ['Durum', 'Telefonla kışladan fotoğraf paylaşan bir arkadaşınızı gördünüz. Ne yaparsınız?', 'Hemen uyarır, paylaşımı kaldırmasını sağlar ve amirime bildiririm. Bir fotoğraf birliğin yerini ve durumunu açığa çıkarabilir.']
        ],
        msu: [
            ['Kişisel', 'Neden asker olmak istiyorsunuz? Sivil üniversite yerine neden MSÜ?', 'Kararının nasıl oluştuğunu bir olayla anlat. Lisans ya da ön lisans eğitimini askerî disiplin ve liderlikle birlikte almak istediğini söyle.', { r: 1, t: 'Komisyonun en çok önem verdiği soru. "Ailem istedi" ya da "puanım yetti" deme.' }],
            ['Kişisel', 'Neden bu harp okulunu ya da astsubay okulunu tercih ettiniz?', 'Kuvvetin görevini, okulun özelliğini ve kendi ilgini birleştir. Örnek: deniz tutkusu, uçuş isteği, kara birliklerinde liderlik.', { r: 1 }],
            ['Kişisel', 'YKS sıralamanız iyiyse neden başka bir bölüm seçmediniz?', 'Tercihinin yedek plan olmadığını göster: hangi alternatifler vardı ve neden buradasın? Kısa ve net söyle.', { r: 1 }],
            ['Kişisel', 'Yatılı ve kurallı okul hayatına uyum sağlayabilir misiniz?', 'Evet. Günlük programa, izin düzenine ve ortak yaşama hazır olduğunu bir örnekle göster.', { r: 1 }],
            ['Kişisel', 'Astsubay MYO çıkarsa gider misiniz?', 'Tercih listene yazdıysan evet de ve nedenini söyle. İki mesleğin de ordunun omurgası olduğunu belirt; birini küçümseme.', { r: 1 }],
            ['Tarih', 'Atatürk Harp Okuluna hangi yıl girdi?', '1899. 1902\'de teğmen olarak mezun oldu, 1905\'te Harp Akademisini kurmay yüzbaşı olarak bitirdi. Okul numarası 1283\'tür.', { r: 1 }],
            ['Kurum', 'Deniz Harp Okulu ne zaman kuruldu? "Bahriyeli" ne demektir?', '1773\'te Mühendishane-i Bahr-i Hümayun olarak kuruldu. Bahriyeli, deniz kuvvetleri mensubu demektir; denizcilik gelenekleriyle yetişen askeri anlatır.', { r: 1 }],
            ['Kurum', 'Harp okulları nerededir?', 'Kara Harp Okulu Ankara, Deniz Harp Okulu İstanbul (Tuzla), Hava Harp Okulu İstanbul (Yeşilyurt).'],
            ['Kurum', 'Harp okulu ile astsubay MYO arasındaki fark nedir?', 'Harp okulu 4 yıllık lisans eğitimi verir, mezunu teğmen olur. Astsubay MYO 2 yıllık ön lisans eğitimi verir, mezunu astsubay çavuş olur.'],
            ['Tarih', 'Anzaklar kimdir?', 'Çanakkale\'de İngiliz ordusu içinde savaşan Avustralya ve Yeni Zelanda kolordusudur (ANZAC). 25 Nisan 1915\'te Arıburnu\'na çıktılar. Her yıl 25 Nisan\'da Gelibolu\'da anma töreni yapılır.', { r: 1 }],
            ['Durum', 'Okulda arkadaşınızın kopya çektiğini gördünüz. Ne yaparsınız?', 'Kabul etmem ve uyarırım; durum sürerse yetkiliye bildiririm. Askerlikte dürüstlük can güvenliği demektir.'],
            ['Durum', 'Ailenizi uzun süre göremeyeceksiniz. Zorlanmaz mısınız?', 'Özlerim, ama bu kararı bilerek verdim. Ailemin desteğini aldım. Okul arkadaşlarım ikinci ailem olacak.', { r: 1 }]
        ],

        // ==========================================
        // 🟢 JANDARMA (ortak)
        // ==========================================
        jandarma: [
            ['Kişisel', 'Neden jandarma olmak istiyorsunuz?', 'Askerî disiplin ile kolluk hizmetini birleştirdiği için. Halkla iç içe, kırsalda huzuru sağlama isteğini bir örnekle anlat.', { r: 1, t: '"Neden polis değil?" takip sorusuna hazır ol: görev bölgesi, askerî yapı, kırsalda çalışma isteği.' }],
            ['Kurum', 'Jandarma hangi bakanlığa bağlıdır?', 'İçişleri Bakanlığına bağlı, silahlı genel kolluk kuvvetidir (2016\'dan beri).', { r: 1 }],
            ['Kurum', 'İçişleri Bakanı ve Jandarma Genel Komutanı kimdir?', `İçişleri Bakanı ${PEOPLE.icisleri}, Jandarma Genel Komutanı ${PEOPLE.jandarma}.`, { r: 1, t: check }],
            ['Kurum', 'Jandarmanın kuruluş tarihi nedir?', '14 Haziran 1839 — her yıl kuruluş yıldönümü olarak kutlanır.', { r: 1 }],
            ['Mevzuat', 'Jandarmanın teşkilat kanunu hangisidir?', '2803 sayılı Jandarma Teşkilat, Görev ve Yetkileri Kanunu (1983).', { r: 1 }],
            ['Mevzuat', 'Jandarmanın görevleri kaça ayrılır?', '2803 md. 7: Mülki (asayiş, kaçakçılığı önleme, cezaevlerinin dış koruması), adli (suç sonrası işlemler), askerî ve diğer görevler.', { r: 1 }],
            ['Mevzuat', 'Jandarmanın sorumluluk alanı neresidir?', '2803 md. 10: Polis görev sahası dışı; il ve ilçe belediye sınırları dışında kalan ya da polis teşkilatı bulunmayan yerler. İçişleri Bakanı bir il ya da ilçenin tamamını polis veya jandarma alanı yapabilir.', { r: 1 }],
            ['Kurum', 'Jandarma ile polis arasındaki fark nedir?', 'İkisi de İçişleri Bakanlığına bağlı genel kolluktur. Polis il ve ilçe merkezlerinde, jandarma ağırlıkla kırsalda görevlidir. Jandarma askerî hiyerarşi ve rütbe düzenine sahiptir.', { r: 1 }],
            ['Kurum', 'JSGA ve JAMYO nedir?', 'JSGA: Jandarma ve Sahil Güvenlik Akademisi (2016). JAMYO: Jandarma Astsubay Meslek Yüksekokulu. Muvazzaf astsubaylar Astsubay Eğitim Merkezinde (ASEM) yetişir.'],
            ['Kurum', 'JÖH, JÖAK ve JAK nedir?', 'JÖH: Jandarma Özel Harekât. JÖAK: Jandarma Komando Özel Asayiş Komutanlığı. JAK: Jandarma Arama Kurtarma.'],
            ['Kurum', 'JASAT nedir?', 'Jandarma Suç Araştırma Timleri. Faili belli olmayan ve önemli olayların aydınlatılmasında çalışan uzman timlerdir.'],
            ['Kurum', 'Sahil Güvenlik Komutanlığı hangi bakanlığa bağlıdır?', 'İçişleri Bakanlığına. Denizlerde ve kıyılarda kolluk görevi yapar.'],
            ['Kurum', 'İl ve ilçede jandarmanın mülki amiri kimdir?', 'İlde vali, ilçede kaymakam. Adli görevlerde ise Cumhuriyet savcısının emirlerini yerine getirir.'],
            ['Kurum', 'Jandarmada kullanılan subay rütbelerini sayınız.', RUTBE_SUBAY],
            ['Kurum', 'Astsubay rütbelerini sayınız.', RUTBE_ASTSUBAY, { r: 1 }],
            ['Kurum', '156 numara nedir?', 'Jandarma ihbar hattı; bugün 112 Acil Çağrı altında birleştirilmiştir.'],
            ['Mevzuat', 'Gözaltı süresi (bireysel suçlarda) ne kadardır?', 'Yakalama yerine en yakın hâkime gönderilme için gereken süre (en fazla 12 saat) hariç 24 saat (CMK md. 91).'],
            ['Mevzuat', 'Önleyici kolluk ile adli kolluk farkı nedir?', 'Önleyici kolluk suç işlenmeden önce kamu düzenini korur; adli kolluk suç işlendikten sonra savcının emriyle delil toplar ve faili yakalar.', { r: 1 }],
            ['Mevzuat', 'Yakalanan kişinin hakları nelerdir?', 'Yakalama sebebini öğrenme, susma, avukat yardımından yararlanma, yakınına haber verilmesini isteme ve sağlık kontrolü. Haklar yakalama anında bildirilir.'],
            ['Mevzuat', 'Kolluğun zor ve silah kullanma yetkisi nasıl kullanılır?', 'Kademeli ve orantılı: bedenî kuvvet, maddi güç, şartları oluşursa silah. Silahtan önce "Dur" çağrısı yapılır; öncelik kişiyi etkisiz hâle getirmektir.'],
            ['Durum', 'Köyde iki aile arasında arazi kavgası var. Ne yaparsınız?', 'Tarafları ayırır, güvenliği sağlar, silah olup olmadığını kontrol ederim. Tarafsız biçimde dinler, tutanak tutar ve savcıya bilgi veririm. Gerginlik sürerse devriyeyi sıklaştırır, muhtar ve kaymakamlıkla barış zemini ararım.'],
            ['Durum', 'Aile içi şiddet ihbarında ne yaparsınız?', 'Hemen olay yerine gider, mağduru güvenli yere alır, tarafları ayırırım. Sağlık yardımı sağlar, 6284 sayılı Kanun\'daki koruyucu tedbirleri başlatır ve savcıya bilgi veririm. Tarafları "barıştırıp" dönmem.'],
            ['Durum', 'Yol kontrolünde tanıdığınız biri alkollü çıktı. Ne yaparsınız?', 'İşlemi herkese uyguladığım gibi yaparım. Gerekirse tarafsızlık için işlemi başka personele bırakırım. Görmezden gelmek suçtur.'],
            ['Kurum', 'Jandarma personelinde bulunması gereken özellikler nelerdir?', 'Disiplin, dürüstlük, halkla iyi ilişki, fiziki dayanıklılık, kırsalda zor şartlara uyum ve hukuka bağlılık.'],
            ['Güncel', 'KADES nedir?', 'Kadın Destek Uygulaması: şiddet tehlikesindeki kadınların tek tuşla kolluğa ihbar gönderebildiği mobil uygulama. Jandarma bölgesinde ihbar jandarmaya düşer.'],
            ['Genel kültür', 'Sınır illerimizden örnekler veriniz.', 'Edirne (Yunanistan, Bulgaristan), Kırklareli (Bulgaristan), Artvin (Gürcistan), Kars (Ermenistan), Iğdır (Ermenistan, Nahçıvan, İran), Van (İran), Hakkâri (İran, Irak), Şırnak (Irak, Suriye), Hatay ve Şanlıurfa (Suriye).', { r: 1, t: 'Edirne hem Yunanistan hem Bulgaristan ile, Hakkâri hem İran hem Irak ile komşudur.' }],
            ['Genel kültür', '"Devlet Ana" romanı kimindir, neyi anlatır?', 'Kemal Tahir\'in eseridir. Osmanlı Beyliği\'nin kuruluş dönemini anlatır.', { r: 1 }]
        ],
        asem: [
            ['Kişisel', 'Neden jandarma astsubayı olmak istiyorsunuz?', 'Sahada ekibin başında olmak ve vatandaşla doğrudan çalışmak istediğini söyle. Eğitiminin başvurduğun branşa katkısını ekle.', { r: 1 }],
            ['Kurum', 'Jandarma astsubayı hangi görevlerde çalışır?', 'Karakol komutanlığı, devriye ve asayiş timleri, trafik, istihbarat, olay yeri inceleme, komando birlikleri, muhabere, bakım ve personel gibi alanlarda görev yapar.'],
            ['Kurum', 'Karakol komutanının sorumlulukları nelerdir?', 'Bölgesinin asayişini sağlamak, personeli ve araçları yönetmek, adli işlemleri savcı emrinde yürütmek, muhtar ve vatandaşla ilişkiyi sıcak tutmak.'],
            ['Durum', 'Karakolunuza kayıp çocuk ihbarı geldi. İlk ne yaparsınız?', 'Beklemeden bilgileri ve son görüldüğü yeri alır, ekipleri çıkarır, savcıya ve üst komutanlığa bildiririm. Fotoğraf ve kamera kayıtlarını toplatır; JAK ve iz takip köpeği desteği isterim. İlk saatler en değerlisidir.'],
            ['Durum', 'Olay yerine ilk siz ulaştınız. Neler yaparsınız?', 'Kendi güvenliğim, yaralıya yardım, çevreyi şeritle kapatma, delile dokunmama ve dokundurmama, tanıkları ayırma, savcıya ve olay yeri incelemeye haber verme.'],
            ['Durum', 'Personeliniz vatandaşa kaba davrandı. Ne yaparsınız?', 'Vatandaştan özür diler ve işini görürüm. Personeli baş başa uyarır, tekrarında disiplin işlemi başlatırım. Vatandaşın güveni kurumun en büyük gücüdür.'],
            ['Mevzuat', 'Genel kolluk personelinin disiplin kanunu hangisidir?', '7068 sayılı Kanun. Jandarma, Emniyet ve Sahil Güvenlik personelini kapsar. Cezalar uyarma ve kınamadan meslekten ve devlet memurluğundan çıkarmaya kadar uzanır.']
        ],
        jamyo: [
            ['Kişisel', 'Neden JAMYO\'yu tercih ettiniz?', 'Genç yaşta mesleğe başlamak, askerî disiplin içinde ön lisans eğitimi almak ve kırsalda halka hizmet etmek istediğini söyle.', { r: 1 }],
            ['Kişisel', 'Lisede hangi başarılarınız oldu?', 'Ders, spor, sosyal sorumluluk ya da takım görevinden bir örnek ver. Küçük de olsa gerçek ve ayrıntılı anlat.'],
            ['Kurum', 'JAMYO\'da eğitim ne kadar sürer, mezun olunca ne olursunuz?', 'Ön lisans düzeyinde iki yıldır. Başarıyla bitirenler jandarma astsubay çavuş olarak göreve başlar.'],
            ['Kişisel', 'Yatılı ve disiplinli bir okula hazır mısınız?', 'Evet. Günlük düzeni, izinleri ve ortak yaşamı araştırdığını göster; uyum sağladığın bir ortamdan örnek ver.'],
            ['Durum', 'Okulda bir arkadaşınız zorbalığa uğruyor. Ne yaparsınız?', 'Seyirci kalmam; araya girer, arkadaşımın yanında durur ve sınıf komutanına bildiririm.'],
            ['Durum', 'Ders ile spor eğitimini birlikte yürütmekte zorlanırsanız ne yaparsınız?', 'Günümü planlar, eksik olduğum derse sabit zaman ayırırım. Zorlanınca saklamaz, komutanımdan ve arkadaşlarımdan destek isterim.']
        ],
        jsga: [
            ['Kişisel', 'Neden jandarma subayı olmak istiyorsunuz?', 'Liderlik ile kolluk hizmetini birleştirmek istediğini söyle. Yönetme, plan yapma ve sorumluluk alma örneği ver.', { r: 1 }],
            ['Kurum', 'İlçe Jandarma Komutanının görevi nedir?', 'İlçedeki jandarma birliklerini sevk ve idare eder. Kaymakama karşı mülki, savcıya karşı adli görevlerden sorumludur; karakolları denetler ve asayiş planını yapar.'],
            ['Kurum', 'JSGA ne zaman ve neden kuruldu?', '2016\'da Jandarma ve Sahil Güvenliğin İçişleri Bakanlığına bağlanmasının ardından, bu iki kurumun subay, astsubay ve diğer personelini yetiştirmek için kuruldu.'],
            ['Durum', 'Bölgenizde hırsızlık arttı. Komutan olarak ne yaparsınız?', 'Olayların yerini, saatini ve yöntemini analiz ederim. Devriyeyi buna göre planlar, muhtar ve güvenlik korucularıyla iş birliği yapar, vatandaşı bilgilendiririm. Sonucu ölçüp planı güncellerim.'],
            ['Durum', 'Kanuna uygun olmayan bir ricayı nüfuzlu biri iletti. Ne yaparsınız?', 'Nazik ve açık biçimde reddederim. Baskı sürerse tutanak tutar, amirime bildiririm. Kanun önünde herkes eşittir.'],
            ['Durum', 'Toplumsal olayda kalabalık dağılmıyor. Nasıl hareket edersiniz?', 'Mülki amirin emri ve kanuna göre hareket ederim. Önce duyulacak biçimde uyarı ve dağılma süresi, sonra kademeli ve orantılı müdahale. Kaçış yolu açık bırakılır, yaralılar için sağlık ekibi hazır tutulur.'],
            ['Mevzuat', 'Önleme araması ile adli arama arasındaki fark nedir?', 'Önleme araması suç işlenmeden önce, hâkim kararı ya da gecikmesinde sakınca varsa mülki amirin yazılı emriyle yapılır; konutta yapılamaz. Adli arama suç şüphesi üzerine hâkim kararı, gecikmesinde sakınca varsa savcının yazılı emriyle yapılır.']
        ],
        juzman: [
            ['Kişisel', 'Neden jandarma uzman erbaşı olmak istiyorsunuz?', 'Sahada, halkın içinde görev yapma isteğini anlat. Askerlik tecrüben ya da fiziki hazırlığınla destekle.', { r: 1 }],
            ['Kurum', 'Uzman erbaş kimdir, rütbeleri nelerdir?', '3269 sayılı Kanun\'a göre, devamlılık isteyen teknik ve kritik görevlerde sözleşmeli çalışan personeldir. Rütbeleri uzman onbaşı ve uzman çavuştur.', { r: 1 }],
            ['Kurum', 'Jandarma uzman çavuşu hangi görevleri yapar?', 'Karakol ve devriye hizmeti, asayiş timleri, trafik, komando birlikleri, cezaevi dış koruması ve sevk gibi görevlerde çalışır.'],
            ['Kişisel', 'Askerliğinizi nerede yaptınız, ne öğrendiniz?', 'Birliğini, görevini ve komutanının rütbesini doğru söyle. Öğrendiğin bir disiplin örneği ver. Yapmadıysan bunu açıkça belirt.', { r: 1 }],
            ['Durum', 'Devriyede silahlı bir şüpheliyle karşılaştınız. Ne yaparsınız?', 'Siper alır, kendimi tanıtıp "Jandarma! Dur!" ihtarı yapar, destek isterim. Çevredekileri uzaklaştırırım. Silahı kanunun şartları oluşursa ve orantılı kullanırım.'],
            ['Durum', 'Vatandaş size hakaret ediyor. Ne yaparsınız?', 'Sakin kalır, tartışmaya girmem. Uyarırım; sürerse kimlik tespiti yapıp tutanak tutar, işlemi hukuka göre yürütürüm.'],
            ['Durum', 'Karakola gelen yaşlı bir köylü derdini anlatamıyor. Ne yaparsınız?', 'Oturtur, sabırla dinlerim. Gerekirse yakınını ya da tercüman çağırırım. İşini sonuçlandırmadan göndermem.'],
            ['Kurum', 'Silah emniyetinin temel kuralları nelerdir?', 'Her silahı dolu kabul et. Namluyu insana çevirme. Ateş edene kadar parmağını tetikten uzak tut. Hedefini ve arkasını bilmeden ateş etme.']
        ],

        // ==========================================
        // 🔵 POLİS (ortak)
        // ==========================================
        polis: [
            ['Kişisel', 'Neden polis olmak istiyorsunuz?', 'Seni bu mesleğe yönelten somut bir olayı anlat. İnsanlara yardım etme, adalet ve düzen isteğini bir örnekle destekle.', { r: 1, t: '"Üniforma sevgisi" ya da "iş garantisi" tek başına yetmez. "Neden jandarma değil?" takip sorusuna hazır ol.' }],
            ['Kişisel', 'Polis olarak sizi en çok ne zorlar?', 'Gerçekçi ol: çocukların mağdur olduğu olaylar ya da düzensiz mesai gibi. Ardından nasıl başa çıkacağını söyle: ekip desteği, spor, gerekirse psikolojik destek.', { r: 1 }],
            ['Kurum', 'Polis teşkilatının kuruluş tarihi nedir?', '10 Nisan 1845 — her yıl Türk Polis Teşkilatı\'nın kuruluş yıldönümü olarak kutlanır.', { r: 1 }],
            ['Kurum', 'İçişleri Bakanı ve Emniyet Genel Müdürü kimdir?', `İçişleri Bakanı ${PEOPLE.icisleri}, Emniyet Genel Müdürü ${PEOPLE.emniyet}.`, { r: 1, t: check }],
            ['Kurum', 'POMEM, PMYO ve PAEM nedir?', 'POMEM: Polis Meslek Eğitim Merkezi (ön lisans ve lisans mezunları). PMYO: Polis Meslek Yüksekokulu (lise mezunları). PAEM: Polis Amirleri Eğitim Merkezi. Hepsi Polis Akademisi\'ne bağlıdır.'],
            ['Kurum', 'Polis rütbelerini sırayla sayınız.', 'Polis Memuru, Komiser Yardımcısı, Komiser, Başkomiser, Emniyet Amiri, 4., 3., 2. ve 1. Sınıf Emniyet Müdürü, Sınıf Üstü Emniyet Müdürü.', { r: 1 }],
            ['Kurum', 'PÖH nedir?', 'Polis Özel Harekât — terör, rehine ve yüksek riskli operasyonlarda görev yapan özel birim.'],
            ['Kurum', '155 numara nedir?', 'Polis İmdat hattı; bugün 112 Acil Çağrı altında birleştirilmiştir.'],
            ['Kurum', 'Toplum destekli polislik nedir?', 'Polisin halkla iş birliği yaparak suçu önlemeye odaklandığı, güvene dayalı hizmet anlayışı.'],
            ['Kurum', 'Polis etiği denince ne anlıyorsunuz?', 'Hukuka bağlılık, tarafsızlık, insan haklarına saygı, dürüstlük ve orantılı güç kullanımı.'],
            ['Mevzuat', 'Emniyet Teşkilatı Kanunu kaç sayılıdır?', '3201 sayılı Emniyet Teşkilatı Kanunu (1937).', { r: 1 }],
            ['Mevzuat', 'PVSK nedir?', '2559 sayılı Polis Vazife ve Salahiyet Kanunu (1934) — polisin görev ve yetkilerini düzenler.', { r: 1 }],
            ['Mevzuat', 'Polisin genel görevleri nelerdir?', 'Asayişi, kamu düzenini, genel ahlakı korumak; kişilerin can, mal ve ırz güvenliğini sağlamak; suçları önlemek ve adli görevleri yürütmek (PVSK md. 1).', { r: 1 }],
            ['Mevzuat', 'Polisin zor ve silah kullanma yetkisi hangi maddede düzenlenir?', 'PVSK md. 16 — kademeli zor kullanma: bedenî kuvvet, maddi güç ve son çare olarak silah.', { r: 1 }],
            ['Mevzuat', 'Polis hangi hâllerde silah kullanabilir?', 'PVSK md. 16: meşru savunmada; bedenî ve maddi güçle kırılamayan direnişe karşı; hakkında yakalama ya da tutuklama kararı olan veya suçüstü kaçan kişiyi yakalamak için; molotof ve benzeri silahlı saldırıyı etkisiz kılmak için. Kaçana önce "Dur" çağrısı yapılır.'],
            ['Mevzuat', 'Durdurma ve kimlik sorma yetkisi nedir?', 'PVSK md. 4/A: Polis, makul bir sebep varsa kişileri ve araçları durdurup kimlik sorabilir. Kendini tanıtır, durdurma sebebini söyler. Süreklilik arz edecek, keyfî durdurma yapılamaz.'],
            ['Mevzuat', 'Önleme araması ile adli arama arasındaki fark nedir?', 'Önleme araması suç işlenmeden önce, hâkim kararı ya da gecikmesinde sakınca varsa mülki amirin yazılı emriyle yapılır; konutta yapılamaz (PVSK md. 9). Adli arama suç şüphesi üzerine hâkim kararı, gecikmesinde sakınca varsa savcının yazılı emriyle yapılır.'],
            ['Mevzuat', 'Gözaltı süresi (bireysel suçlarda) ne kadardır?', 'Yakalama yerine en yakın hâkime gönderilme için gereken süre (en fazla 12 saat) hariç 24 saat (CMK md. 91).'],
            ['Mevzuat', 'Yakalama, gözaltı ve tutuklama farkı nedir?', 'Yakalama kişinin özgürlüğünün geçici olarak kısıtlanmasıdır. Gözaltı kararını savcı verir. Tutuklama yalnızca hâkim kararıyla olur.'],
            ['Mevzuat', 'Yakalanan kişinin hakları nelerdir?', 'Yakalama sebebini öğrenme, susma, avukat yardımından yararlanma, yakınına haber verilmesini isteme ve sağlık kontrolü. Haklar yakalama anında bildirilir.'],
            ['Mevzuat', 'Önleyici kolluk ile adli kolluk farkı nedir?', 'Önleyici (idari) kolluk suç işlenmeden önce düzeni korur; adli kolluk suçtan sonra savcının emri ve gözetiminde soruşturma işlemlerini yürütür.', { r: 1 }],
            ['Durum', 'Bir vatandaş size rüşvet teklif ederse ne yaparsınız?', 'Kesinlikle reddeder, durumu tutanakla amirime ve adli makamlara bildiririm. Rüşvet (TCK md. 252) teklif eden için de suçtur.', { r: 1 }],
            ['Durum', 'Aile içi şiddet ihbarına gittiniz, mağdur şikâyetçi değil. Ne yaparsınız?', 'Mağduru şüpheliden ayrı ve güvenli yerde dinler, sağlık yardımı sağlarım. 6284 sayılı Kanun\'daki tedbirler şikâyete bağlı değildir; işlemi başlatır, savcıya bilgi veririm.'],
            ['Durum', 'Vatandaş size hakaret ediyor ve sizi telefonuyla çekiyor. Ne yaparsınız?', 'Sakin ve saygılı kalırım, işimi kurallara göre sürdürürüm. Uyarırım; hakaret sürerse tutanakla adli işlem yaparım. Öfkeyle tepki vermem.'],
            ['Durum', 'Ekip arkadaşınız şüpheliye gereksiz güç kullanıyor. Ne yaparsınız?', 'Hemen müdahale eder ve durdururum. Yaralı varsa sağlık yardımı sağlar, amirime bildiririm. Orantısız güç suçtur; sessiz kalmak da sorumluluk doğurur.'],
            ['Durum', 'İzinliyken hırsızlık gördünüz. Ne yaparsınız?', '112\'ye haber verir, şüphelinin eşkâlini ve kaçış yönünü bildiririm. Güvenliyse müdahale ederim; PVSK polise görev dışında da suçüstü hâlinde müdahale sorumluluğu yükler.'],
            ['Güncel', 'KADES nedir?', 'Kadın Destek Uygulaması: şiddet tehlikesindeki kadınların tek tuşla kolluğa ihbar gönderebildiği mobil uygulama.'],
            ['Güncel', 'En sık görülen siber dolandırıcılık yöntemleri nelerdir?', 'Sahte banka ve kargo mesajları (oltalama), kendini polis ya da savcı olarak tanıtan aramalar, sahte yatırım siteleri ve hesap kiralama. Vatandaşa "polis ya da savcı asla para istemez" bilgisi verilir.'],
            ['Güncel', 'Uyuşturucuyla mücadelede polisin rolü nedir?', 'Üretim ve satışa operasyon, okul çevresinde önleyici devriye, bağımlıları tedaviye yönlendirme ve aile bilgilendirmesi. Narkotik suçlarla mücadele birimleri bu işi yürütür.']
        ],
        pomem: [
            ['Kişisel', 'Bölümünüzü okudunuz, neden kendi mesleğinizi yapmıyorsunuz?', 'Bölümünün sana kazandırdığını polisliğe bağla (iletişim, hukuk, bilişim, spor). Polisliği iş bulamadığın için değil, istediğin için seçtiğini göster.'],
            ['Kurum', 'POMEM\'den mezun olunca hangi unvanla göreve başlarsınız?', 'Eğitimi başarıyla bitirenler polis memuru olarak atanır. Tayin ve hizmet bölgeleri mevzuata göre belirlenir.'],
            ['Kişisel', 'Vardiyalı çalışma ve doğu görevine hazır mısınız?', 'Evet. Bunun mesleğin parçası olduğunu bildiğini, ailenle konuştuğunu söyle.'],
            ['Durum', 'Trafikte durdurduğunuz kişi milletvekili yakını olduğunu söyledi. Ne yaparsınız?', 'Saygılı davranır, işlemi kurala göre yaparım. Kanun herkese eşit uygulanır. Baskı olursa tutanak tutar, amirime bildiririm.'],
            ['Durum', 'Emniyette ilk gününüz. Kıdemli arkadaşınız kural dışı bir kısayol öğretiyor. Ne yaparsınız?', 'Nazikçe mevzuata uygun yapmak istediğimi söylerim. Israr ederse amirime danışırım. Tecrübeden öğrenirim, ama hukuka aykırı alışkanlığı almam.']
        ],
        pmyo: [
            ['Kişisel', 'Neden üniversitede başka bir bölüm değil de PMYO?', 'Genç yaşta mesleğe başlamak ve eğitimi uygulamayla birlikte almak istediğini söyle. Kararını kendin verdiğini göster.', { r: 1 }],
            ['Kurum', 'PMYO eğitimi ne kadar sürer?', 'Ön lisans düzeyinde iki yıldır. Mezunlar başarı şartlarını sağlarsa polis memuru olarak atanır.'],
            ['Kişisel', 'Lisede arkadaşlarınız sizi nasıl tanımlardı?', 'İki özellik ve birer örnek ver (güvenilir, sakin, yardımsever). Abartma; komisyon ayrıntı sorabilir.'],
            ['Durum', 'Arkadaş grubunuzda uyuşturucu kullanan biri olduğunu öğrendiniz. Ne yaparsınız?', 'Yanında durup tedaviye yönlendirir, ailesine ve yetkililere ulaşılmasını sağlarım. O ortamdan uzaklaşırım. Satan biri varsa mutlaka ihbar ederim.']
        ],
        paem: [
            ['Kişisel', 'Neden polis memuru değil de amir olmak istiyorsunuz?', 'Ekip yönetme, plan yapma ve sorumluluk alma isteğini örnekle anlat. Sahayı bilmeden amir olunmayacağını da söyle.', { r: 1 }],
            ['Kurum', 'Komiser yardımcısının görevi nedir?', 'İlk kademe amirdir. Ekibini sevk ve idare eder, işlemleri denetler, evrakın hukuka uygunluğundan ve personelinin davranışından sorumludur.'],
            ['Durum', 'Sizden 20 yıl kıdemli bir polis memuru emrinizi uygulamıyor. Ne yaparsınız?', 'Önce baş başa konuşup nedenini öğrenirim. Tecrübesine değer verdiğimi, ama emrin uygulanacağını açıkça söylerim. Sürerse disiplin sürecini başlatırım.'],
            ['Durum', 'Ekibiniz olay yerinde delili bozdu. Ne yaparsınız?', 'Durumu saklamam; savcıya ve olay yeri incelemeye hemen bildirir, tutanağa yazarım. Kalan delilleri korur, sonra ekibe eğitim veririm.'],
            ['Durum', 'Kısıtlı personelle aynı anda iki ihbar geldi. Nasıl önceliklendirirsiniz?', 'Can güvenliği olan ihbara öncelik veririm. Diğerine en yakın ekibi ya da destek yönlendirir, ihbarcıyı bilgilendiririm. Kararımı ve saatini kaydederim.'],
            ['Mevzuat', 'Emniyet personelinin disiplin kanunu hangisidir?', '7068 sayılı Kanun. Emniyet, Jandarma ve Sahil Güvenlik personelini kapsar. Cezalar uyarma, kınama, aylıktan kesme, uzun ve kısa süreli durdurma, meslekten ve devlet memurluğundan çıkarmadır.'],
            ['Mevzuat', 'Kolluk amirinin yazılı emriyle arama yapılabilir mi?', 'CMK md. 119: Gecikmesinde sakınca varsa savcı yazılı emir verir; savcıya ulaşılamazsa kolluk amirinin yazılı emriyle arama yapılabilir. Konut, işyeri ve kamuya açık olmayan kapalı alanlarda kolluk amiri emri yetmez.']
        ]
    };

    // ==========================================
    // 📏 DEĞERLENDİRME ÖLÇÜTLERİ
    // ==========================================
    const J5 = ['Konu bilgisi', 'Soruyu kavrama', 'Özgüven', 'İfade etme', 'Beden dili'];
    const CRITERIA = {
        asem: { items: J5, note: 'Her ölçüt 20 puan. Geçmek için en az 60 gerekir; mülakat başarı puanının %30\'udur. Mülakata itiraz edilemez.', source: 'Jandarma 2026 astsubay kılavuzu' },
        juzman: { items: ['Genel görünüm ve tavır', 'Anlama ve anlatma', 'Ses tonu ve konuşma', 'Kendine güven', 'Mesleğe uygunluk'], note: 'Mülakat 15 puandır, geçmek için en az 10 gerekir. Mülakata itiraz edilemez.', source: 'Jandarma 2027 uzman erbaş kılavuzu' },
        jamyo: { items: J5, note: 'Mülakat başarı puanının %35\'idir. Ölçütler jandarma astsubay kılavuzundan alındı.', source: 'JAMYO ve astsubay 2026 kılavuzları' },
        jsga: { items: J5, note: 'Ölçütler jandarma astsubay kılavuzundan alındı; subay alımı için kendi kılavuzunu kontrol et.', source: 'Jandarma 2026 astsubay kılavuzu' },
        polis: { items: ['Mesleki bilgi', 'Muhakeme ve kavrama', 'İfade etme', 'Özgüven ve ikna', 'Tutum ve davranış'], note: 'Haberlere göre 100 üzerinden en az 70 gerekir ve mülakat nihai puanın %50\'sidir.', source: 'Basın; resmi kılavuzu kontrol et' },
        tsk: { items: ['Askerliğe uygunluk ve duruş', 'Motivasyon', 'Bilgi ve genel kültür', 'İfade etme', 'Muhakeme'], note: 'MSB\'nin ölçüt listesine ulaşılamadı; bu başlıklar aday anlatımlarından derlendi. Bazı adaylar mülakatın yaklaşık 10 dakika sürdüğünü ve komisyondaki üyelerin birer ikişer soru sorduğunu aktarıyor.', source: 'Aday anlatımları' }
    };

    const TIPS = {
        tsk: ['Kısa ve net konuş; "Komutanım" hitabını unutma.', 'İzinle otur, dik dur, ellerini dizinde tut.', 'Bilmediğin soruda "Bilmiyorum komutanım, öğreneceğim" de; uydurma.', 'Cevabı soruyu soran üyeye bakarak başlat, diğer üyelere de göz teması kur.', 'Yorum sorusunda önce bilgiyi, sonra görüşünü söyle.'],
        jandarma: ['"Komutanım" hitabıyla, kısa ve net cevap ver.', 'Her cevap 5 ölçütte puanlanır: bilgi kadar ifade ve beden dili de önemlidir.', 'Sade ve ütülü giyin; göz teması kur.', 'Bilmediğin konuda dürüst ol; özgüvenini kaybetme.', '2803 sayılı Kanun\'un 7. ve 10. maddelerini kendi cümlelerinle anlat.'],
        polis: ['Komisyona saygılı hitap et, göz teması kur, sakin konuş.', 'Durum sorusunda sıra: can güvenliği, hukuk, bildirme, tutanak.', 'PVSK, 3201 ve CMK temel kavramlarını bil.', 'Kendini tanıtmayı 1 dakikada, net bir hikâyeyle prova et.', 'Baskı sorusunda ses tonunu değiştirme; ölçülen şey sakinliğindir.']
    };

    // Rütbe & teşkilat testi: kuruma özel bilgi soruları (ilk seçenek doğrudur, ekranda karıştırılır)
    const MIL = [
        ['Genelkurmay Başkanlığı hangi bakanlığa bağlıdır?', 'Millî Savunma Bakanlığı', 'İçişleri Bakanlığı', 'Dışişleri Bakanlığı', 'Adalet Bakanlığı'],
        ['TSK İç Hizmet Kanunu kaç sayılıdır?', '211', '926', '1632', '2803'],
        ['TSK Personel Kanunu kaç sayılıdır?', '926', '211', '3269', '6413'],
        ['Yurt dışına asker gönderilmesine kim izin verir?', 'TBMM', 'Genelkurmay Başkanlığı', 'NATO', 'Anayasa Mahkemesi'],
        ['Türkiye NATO\'ya hangi yıl üye oldu?', '1952', '1949', '1955', '1974'],
        ['Kara Kuvvetleri Astsubay MYO hangi şehirdedir?', 'Balıkesir', 'Ankara', 'İzmir', 'Yalova'],
        ['Uzman erbaşlar hangi kanuna tabidir?', '3269', '6191', '2559', '3201']
    ];
    const FACTS = {
        tsk: MIL,
        jandarma: [
            ['Jandarma Genel Komutanlığı hangi bakanlığa bağlıdır?', 'İçişleri Bakanlığı', 'Millî Savunma Bakanlığı', 'Adalet Bakanlığı', 'Cumhurbaşkanlığı'],
            ['Jandarma teşkilat kanunu kaç sayılıdır?', '2803', '2559', '3201', '211'],
            ['Jandarmanın kuruluş günü hangisidir?', '14 Haziran 1839', '10 Nisan 1845', '30 Ağustos 1922', '18 Mart 1915'],
            ['İlçede jandarmanın mülki amiri kimdir?', 'Kaymakam', 'Vali', 'Cumhuriyet savcısı', 'Belediye başkanı'],
            ['Jandarma adli görevlerde kimin emrini yerine getirir?', 'Cumhuriyet savcısı', 'Kaymakam', 'Belediye başkanı', 'Muhtar'],
            ['Genel kolluk disiplin kanunu kaç sayılıdır?', '7068', '6413', '926', '6284']
        ],
        polis: [
            ['Polis Vazife ve Salahiyet Kanunu kaç sayılıdır?', '2559', '3201', '5271', '2803'],
            ['Emniyet Teşkilatı Kanunu kaç sayılıdır?', '3201', '2559', '7068', '6284'],
            ['Türk Polis Teşkilatı hangi gün kuruldu?', '10 Nisan 1845', '14 Haziran 1839', '29 Ekim 1923', '23 Nisan 1920'],
            ['İlde genel kolluğun en üst mülki amiri kimdir?', 'Vali', 'İl Emniyet Müdürü', 'Başsavcı', 'Belediye başkanı'],
            ['Tutuklama kararını kim verir?', 'Hâkim', 'Savcı', 'Kolluk amiri', 'Vali'],
            ['Zor ve silah kullanma yetkisi PVSK\'nın hangi maddesindedir?', 'Madde 16', 'Madde 1', 'Madde 4/A', 'Madde 9']
        ]
    };

    const TOPICS = { 'Kişisel': 'chat', 'Durum': 'shield', 'Kurum': 'medal', 'Mevzuat': 'list', 'Tarih': 'trophy', 'Güncel': 'bolt', 'Genel kültür': 'spark' };

    O2.INTERVIEW = {
        asof: ASOF, topics: TOPICS, tips: TIPS, facts: FACTS,
        cards: (branch, track) => {
            const seen = new Set();
            return [...(BANK[track] || []), ...(BANK[branch] || []), ...BANK.common]
                .filter(([, q]) => !seen.has(q) && seen.add(q))
                .map(([cat, q, a, x = {}]) => ({ cat, q, a, reported: !!x.r, tip: x.t || '', own: (BANK[track] || []).some(c => c[1] === q) }));
        },
        criteria: (branch, track) => CRITERIA[track] || CRITERIA[branch]
    };
})();
