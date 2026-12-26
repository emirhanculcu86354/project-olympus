// Olympus Akademi — ek mülakat soruları. Biçim js/53 ile aynı: [konu, soru, cevap, { t: dikkat notu }]
// Görevdeki kişi adı ya da sık değişen sayı içermez; onlar js/53'te ASOF ile birlikte tutulur.
(function () {
    const O2 = window.O2 = window.O2 || {};
    if (!O2.INTERVIEW) return;
    const EK = {
        common: [
            ['Kişisel', 'Hayatınızda aldığınız en zor karar neydi?', 'Gerçek bir örnek seç: durum, seçeneklerin, neye göre karar verdiğin ve sonucu. Kararının arkasında durduğunu göster.', { t: 'Aile içi özel sorunlara girme; okul, iş ya da spordan bir örnek daha güvenlidir.' }],
            ['Kişisel', 'En büyük başarısızlığınız neydi, ne öğrendiniz?', 'Kısa anlat, suçu başkasına atma. Ağırlığı ne öğrendiğine ve sonraki denemede neyi değiştirdiğine ver.'],
            ['Kişisel', 'Takım çalışmasında genellikle hangi rolü üstlenirsiniz?', 'Bir örnekle anlat: iş bölümü, iletişim, aksayan yeri tamamlama. Hem emir alabildiğini hem sorumluluk alabildiğini göster.'],
            ['Kişisel', 'Sizi en çok ne sinirlendirir? O an ne yaparsınız?', 'Haksızlık ya da sorumsuzluk gibi makul bir şey söyle. Asıl önemli olan tepkin: duraklar, sesimi yükseltmem, sorunu konuşarak çözerim.', { t: '"Ben hiç sinirlenmem" inandırıcı değildir.' }],
            ['Kişisel', 'Arkadaşlarınız sizi nasıl anlatır?', 'İki olumlu özellik ve bir küçük eleştiri söyle; her birini kısa bir olayla destekle.'],
            ['Kişisel', 'Bu mülakata nasıl hazırlandınız?', 'Kurumun mevzuatını ve tarihini çalıştığını, spor programını ve güncel haberleri takip ettiğini somut söyle. Planlı olduğun anlaşılsın.'],
            ['Kişisel', 'Bu mesleğin en zor yanı sizce nedir?', 'Aileden uzaklık, düzensiz çalışma saatleri, tehlike ve sorumluluk. Bunları bildiğini, buna rağmen neden istediğini söyle.'],
            ['Kişisel', 'Eklemek istediğiniz bir şey var mı?', 'Kısa bir kapanış yap: ilgileri için teşekkür et ve göreve hazır olduğunu bir cümleyle söyle.', { t: 'Yeni bir konu açma, uzatma.' }],

            ['Durum', 'Size verilen iki görev aynı anda bitmeli. Ne yaparsınız?', 'Aciliyet ve önem sırasına koyarım, yetişmeyeceğini görürsem bunu son ana bırakmadan amirime bildirir, öncelik emri isterim.'],
            ['Durum', 'Emri tam anlamadınız. Ne yaparsınız?', 'Emri tekrar ederek doğrularım, anlamadığım yeri hemen sorarım. Yanlış anlayıp uygulamak, sormaktan çok daha zararlıdır.'],
            ['Durum', 'Bir arkadaşınızın ruhen çöktüğünü ve kendine zarar vermekten söz ettiğini duydunuz. Ne yaparsınız?', 'Onu yalnız bırakmam, sakin dinlerim, tehlikeli eşyalardan uzak tutarım ve hemen amirime ve sağlık birimine haber veririm. Bunu sır olarak saklamam.', { t: 'Sır tutma sözü verme. Can güvenliği sadakatten önce gelir.' }],
            ['Durum', 'Yolda trafik kazası gördünüz, görevli kimse yok. Ne yaparsınız?', 'Önce kendi güvenliğimi ve yolu güvene alırım, 112\'yi arar, yer ve yaralı sayısını bildiririm. Yaralıları zorunlu olmadıkça kıpırdatmam, bildiğim ilk yardımı uygularım.'],
            ['Durum', 'Bulunduğunuz binada yangın çıktı. İlk ne yaparsınız?', 'Çevremdekileri uyarır, 112\'yi ararım. Küçükse söndürücüyle müdahale eder, büyüyorsa insanları merdivenden tahliye ederim; asansör kullanmam, sayım yaparım.'],
            ['Durum', 'Amiriniz bir arkadaşınıza haksız davrandı. Ne yaparsınız?', 'Topluluk önünde tartışma çıkarmam. Uygun zamanda gördüğümü saygılı biçimde söylerim; sorun sürerse arkadaşıma yasal başvuru yollarını hatırlatırım.'],
            ['Durum', 'Yerde bir cüzdan buldunuz. Ne yaparsınız?', 'İçini kurcalamadan en yakın kolluğa teslim ederim. Kaybolmuş eşyayı iade etmeden ya da yetkiliye bildirmeden sahiplenmek TCK 160 kapsamında suçtur.'],
            ['Durum', 'Görev arkadaşınızla aranızda kişisel bir kırgınlık var ama birlikte görevlisiniz. Ne yaparsınız?', 'Kırgınlığı göreve taşımam; görevde tam iş birliği yaparım. Görev bitince konuyu yüz yüze konuşup çözmeye çalışırım.'],

            ['Tarih', 'Mondros Ateşkes Antlaşması\'nın en tehlikeli maddesi hangisidir?', '30 Ekim 1918\'de imzalandı. 7. madde: İtilaf Devletleri güvenliklerini tehdit eden bir durum görürse stratejik noktaları işgal edebilecekti. Bu madde işgallerin gerekçesi yapıldı.'],
            ['Tarih', 'Atatürk Samsun\'a ne zaman, hangi görevle çıktı?', '19 Mayıs 1919\'da, 9. Ordu Müfettişi olarak. Bu tarih Millî Mücadele\'nin başlangıcı kabul edilir.'],
            ['Tarih', 'Amasya Genelgesi neden önemlidir?', '22 Haziran 1919. Millî Mücadele\'nin gerekçesini, amacını ve yöntemini ilk kez ortaya koydu: "Milletin istiklalini yine milletin azim ve kararı kurtaracaktır."'],
            ['Tarih', 'Erzurum ve Sivas kongrelerinin önemi nedir?', 'Erzurum (23 Temmuz - 7 Ağustos 1919): millî sınırlar içinde vatan bir bütündür, manda ve himaye kabul edilemez. Sivas (4-11 Eylül 1919): kararlar bütün yurdu kapsadı, cemiyetler tek çatı altında birleşti.'],
            ['Tarih', 'Misak-ı Millî nedir?', 'Son Osmanlı Mebusan Meclisi\'nin 28 Ocak 1920\'de kabul ettiği, millî sınırları ve tam bağımsızlık şartlarını belirleyen karardır.'],
            ['Tarih', 'TBMM ne zaman, hangi şartlarda açıldı?', '23 Nisan 1920\'de Ankara\'da; İstanbul 16 Mart 1920\'de resmen işgal edilmiş, Mebusan Meclisi dağıtılmıştı. Egemenliğin millete ait olduğunu gösterir.'],
            ['Tarih', 'Tekâlif-i Millîye Emirleri nedir?', 'Sakarya Savaşı öncesinde, Ağustos 1921\'de Başkomutan Mustafa Kemal\'in orduyu donatmak için yayımladığı emirlerdir. Halk giyecek, yiyecek, araç ve silahının bir kısmını orduya verdi.'],
            ['Tarih', 'Mudanya Ateşkes Antlaşması neyi sağladı?', '11 Ekim 1922. Kurtuluş Savaşı\'nın silahlı dönemi sona erdi; Doğu Trakya savaş yapılmadan kurtarıldı.'],
            ['Tarih', 'Saltanat ve halifelik ne zaman kaldırıldı?', 'Saltanat 1 Kasım 1922\'de, halifelik 3 Mart 1924\'te kaldırıldı. Aynı gün, 3 Mart 1924\'te Tevhid-i Tedrisat Kanunu da kabul edildi.'],
            ['Tarih', 'Türk kadını seçme ve seçilme hakkını ne zaman kazandı?', 'Belediye seçimlerinde 1930\'da, muhtarlıkta 1933\'te, milletvekilliğinde 5 Aralık 1934\'te. Birçok Avrupa ülkesinden öncedir.'],
            ['Tarih', 'Harf İnkılabı ne zaman, neden yapıldı?', '1 Kasım 1928. Okuma yazmayı kolaylaştırmak ve yaymak için Latin alfabesi temelli yeni Türk harfleri kabul edildi; ardından Millet Mektepleri açıldı.'],
            ['Tarih', 'Hatay ne zaman Türkiye\'ye katıldı?', '1938\'de bağımsız Hatay Devleti kuruldu, 1939\'da meclisinin kararıyla Türkiye\'ye katıldı. Atatürk\'ün "şahsi meselem" dediği konudur.'],
            ['Tarih', 'Malazgirt Zaferi\'nin önemi nedir?', '26 Ağustos 1071\'de Sultan Alparslan, Bizans İmparatoru Romen Diyojen\'i yendi. Anadolu\'nun kapıları Türklere açıldı.'],
            ['Tarih', 'İstanbul ne zaman ve kim tarafından fethedildi?', '29 Mayıs 1453\'te Fatih Sultan Mehmet tarafından. Doğu Roma (Bizans) sona erdi, İstanbul Osmanlı\'nın başkenti oldu.'],
            ['Tarih', 'Atatürk\'ün "Yurtta sulh, cihanda sulh" sözünü nasıl yorumlarsınız?', 'Türk dış politikasının temelidir: içeride huzur, dışarıda barış. Savunmada zayıflık değil, güçlü ama saldırgan olmayan bir devlet anlayışıdır.'],

            ['Genel kültür', 'Anayasa\'nın değiştirilemeyecek maddeleri hangileridir?', 'İlk üç madde: devletin şekli, Cumhuriyet\'in nitelikleri, devletin bütünlüğü, resmî dili, bayrağı, millî marşı ve başkenti. Bunların değiştirilemeyeceğini 4. madde söyler.'],
            ['Genel kültür', 'Cumhuriyet\'in nitelikleri nelerdir?', 'Anayasa md. 2: insan haklarına saygılı, Atatürk milliyetçiliğine bağlı, demokratik, laik ve sosyal bir hukuk devleti.'],
            ['Genel kültür', 'Hukuk devleti ne demektir?', 'Yönetenler de dahil herkesin hukuk kurallarıyla bağlı olduğu, idarenin işlemlerinin yargı denetimine açık olduğu devlettir.'],
            ['Genel kültür', 'TBMM kaç milletvekilinden oluşur, seçimler kaç yılda bir yapılır?', '600 milletvekili. Meclis ve Cumhurbaşkanlığı seçimleri 5 yılda bir, aynı gün yapılır.'],
            ['Genel kültür', 'Yüksek mahkemelerimizi sayınız.', 'Anayasa\'da sayılan yüksek mahkemeler: Anayasa Mahkemesi, Yargıtay, Danıştay ve Uyuşmazlık Mahkemesi.'],
            ['Genel kültür', 'Laiklik nedir?', 'Devletin din karşısında tarafsız olması ve herkesin din ve vicdan özgürlüğünün güvence altında bulunmasıdır. Dinsizlik demek değildir.'],
            ['Genel kültür', 'Türk Bayrağı hangi kanunla korunur, nasıl kullanılır?', '2893 sayılı Türk Bayrağı Kanunu. Yırtık, sökük, kirli ya da soluk kullanılamaz; oturulan yere serilemez, üzerine basılamaz.'],
            ['Genel kültür', 'Türkiye\'nin en yüksek dağı, en büyük gölü ve en uzun nehri hangileridir?', 'Ağrı Dağı (5.137 m), Van Gölü ve sınırlarımız içinde doğup denize dökülen en uzun nehir Kızılırmak.'],
            ['Genel kültür', 'Türkiye\'de kaç il ve kaç coğrafi bölge vardır?', '81 il, 7 coğrafi bölge: Marmara, Ege, Akdeniz, İç Anadolu, Karadeniz, Doğu Anadolu, Güneydoğu Anadolu.'],
            ['Genel kültür', 'BM Güvenlik Konseyi\'nin daimi üyeleri hangileridir?', 'ABD, Rusya, Çin, Birleşik Krallık ve Fransa. Beşinin de veto hakkı vardır. Birleşmiş Milletler 1945\'te kuruldu.'],
            ['Genel kültür', 'Olağanüstü hâli kim ilan eder?', 'Anayasa md. 119: Cumhurbaşkanı, en çok altı ay için ilan eder; karar aynı gün TBMM\'nin onayına sunulur.'],
            ['Genel kültür', 'Millî Güvenlik Kurulu nedir?', 'Anayasa md. 118. Cumhurbaşkanı başkanlığında toplanır; millî güvenlik politikaları konusunda tavsiye kararları alır.'],
            ['Genel kültür', 'Kanama olan bir yaralıya ne yaparsınız?', '112\'yi ararım. Temiz bir bezle yaranın üzerine doğrudan ve sürekli baskı uygularım; bez dolarsa kaldırmadan üzerine yenisini koyarım, yaralıyı sıcak tutarım.', { t: 'Turnike, baskıyla durmayan hayati kol ve bacak kanamalarında son çaredir.' }],
            ['Güncel', '6 Şubat 2023 depremleri hakkında ne biliyorsunuz?', 'Kahramanmaraş merkezli 7,7 ve 7,6 büyüklüğünde iki deprem aynı gün oldu, 11 ili etkiledi, 50 binden fazla vatandaşımız hayatını kaybetti. TSK, jandarma, polis ve AFAD arama kurtarma ve güvenlikte görev aldı.'],
            ['Güncel', 'Dezenformasyon nedir? Karşılaşınca ne yaparsınız?', 'Kasıtlı yayılan yanlış bilgidir. Resmî kaynaktan doğrulamadan paylaşmam. Halk arasında korku ya da panik yaratmak için bunu alenen yaymak TCK 217/A kapsamında suçtur.'],
            ['Güncel', 'Siber güvenlikte kişisel olarak nelere dikkat edersiniz?', 'Güçlü ve farklı şifreler, iki aşamalı doğrulama, bilinmeyen bağlantıları açmamak, güncellemeleri yapmak ve göreve dair hiçbir şeyi kişisel cihazda paylaşmamak.']
        ],
        tsk: [
            ['Kurum', 'Askerî sancak ile bayrak arasındaki fark nedir?', 'Bayrak milletin ortak simgesidir. Sancak bir birliğe törenle verilen, birliğin onurunu temsil eden bayraktır; birlik onu canı pahasına korur.'],
            ['Kurum', 'Şehitler Günü ve Gaziler Günü ne zamandır?', '18 Mart Şehitler Günü ve Çanakkale Deniz Zaferi; 19 Eylül Gaziler Günü (Sakarya sonrası Atatürk\'e gazi unvanı ve mareşal rütbesi verildiği gün).'],
            ['Kurum', 'Muharip sınıf ile yardımcı sınıf farkı nedir?', 'Muharip sınıflar doğrudan savaşan (piyade, tank, topçu gibi), yardımcı sınıflar ise onları destekleyen (ikmal, ulaştırma, personel, bakım gibi) sınıflardır.'],
            ['Kurum', 'Komando kimdir, eğitimi neden zordur?', 'Zor arazi ve iklimde, küçük birlikler hâlinde görev yapabilen seçkin asker. Eğitim, yorgunluk ve baskı altında doğru karar verme alışkanlığı kazandırır.'],
            ['Kurum', 'Emir komuta zinciri neden önemlidir?', 'Emrin tek kaynaktan, açık ve hızlı inmesini, sorumluluğun belli olmasını sağlar. Zincir bozulursa çelişkili emirler can kaybına yol açabilir.'],
            ['Kurum', 'Nöbet neden kutsal sayılır?', 'Uyuyan arkadaşlarının ve emanet edilen malzemenin güvenliği nöbetçiye bağlıdır. Nöbet yeri izinsiz terk edilmez, nöbet devredilmeden bırakılmaz.'],
            ['Kurum', 'Askerî eğitim ile tatbikat arasındaki fark nedir?', 'Eğitim, bilgi ve beceriyi kazandırır. Tatbikat, birliklerin bunları gerçeğe yakın bir senaryoda birlikte uygulayıp sınamasıdır.'],
            ['Mevzuat', 'Firar nedir?', 'Askerî Ceza Kanunu (1632) md. 66: kıtasından ya da görev yerinden izinsiz olarak altı günden fazla uzak kalmaktır. İzin süresini özürsüz altı günden fazla geçirmek de cezalandırılır.'],
            ['Mevzuat', 'Emre itaatsizlik hangi kanunda düzenlenir?', 'Askerî Ceza Kanunu\'nda (1632) md. 87. Hizmete ilişkin emri hiç yapmamak ya da açıkça reddetmek suçtur.', { t: 'Konusu suç olan emir bunun dışındadır; o emir yerine getirilmez.' }],
            ['Mevzuat', 'NATO\'nun 5. maddesi ne der?', 'Bir üyeye yapılan silahlı saldırı, bütün üyelere yapılmış sayılır. Her üye gerekli gördüğü yardımı yapar. Bugüne kadar yalnız 11 Eylül 2001 saldırılarından sonra işletildi.'],
            ['Durum', 'Kışlada gizli bir belgenin masada açık kaldığını gördünüz. Ne yaparsınız?', 'Belgeyi başkasının görmesini engeller, başından ayrılmadan sorumlusuna ya da amirime bildiririm. İçeriğini okumam, kopyalamam, fotoğrafını çekmem.'],
            ['Durum', 'Yolda şüpheli bir paket ya da el yapımı patlayıcı olabilecek bir cisim gördünüz. Ne yaparsınız?', 'Dokunmam, yakınında telsiz ve telefon kullanmam. Geldiğim izden uzaklaşır, bölgeyi emniyete alır, yeri ve özelliklerini bildirir, uzman ekibi beklerim.'],
            ['Durum', 'Arazide birliğinizden koptunuz. Ne yaparsınız?', 'Sakin kalır, durur, bulunduğum yeri belirlerim. Önceden verilen buluşma noktasına ya da son bilinen yere yönelir, iz ve ışık disiplinine uyar, irtibat kurmaya çalışırım.'],
            ['Durum', 'Esir düşen bir düşman askerine nasıl davranırsınız?', 'Cenevre Sözleşmesi gereği insanca. Silahtan arındırır, güvenliğini sağlar, yaralıysa tedavi ettiririm; kötü muamele yapmam, yaptırmam.'],
            ['Tarih', 'Preveze Deniz Zaferi\'nin önemi nedir?', '1538\'de Barbaros Hayrettin Paşa, Andrea Doria komutasındaki Haçlı donanmasını yendi. Akdeniz\'de Türk üstünlüğü sağlandı; 27 Eylül Deniz Kuvvetleri Günü olarak kutlanır.'],
            ['Tarih', 'Conkbayırı\'nın Çanakkale\'deki önemi nedir?', 'Ağustos 1915\'te Anafartalar Grup Komutanı Mustafa Kemal\'in taarruzuyla geri alınan hâkim tepedir. Göğsüne gelen şarapnel cebindeki saate çarptı.']
        ],
        astsubay: [
            ['Kurum', 'Astsubaya neden "ordunun bel kemiği" denir?', 'Subay ile er arasında köprüdür: emri uygulamaya çevirir, personeli eğitir, malzemeyi bakımlı tutar, tecrübeyi sonraki kuşağa aktarır.'],
            ['Kurum', 'Astsubaylar hangi okulda ve ne kadar eğitim alır?', 'Astsubay meslek yüksekokulunda iki yıllık ön lisans eğitimi alırlar. Sivil kaynaktan alınan üniversite mezunları ise daha kısa bir temel askerlik ve astsubaylık anlayışı kazandırma eğitimi görür.'],
            ['Kişisel', 'Teknik bilginizi kısaca bir ere nasıl öğretirsiniz?', 'Önce anlatır, sonra gösterir, sonra yaptırır, en sonunda düzeltirim. Eğitimde temel sıra budur: anlat, göster, yaptır, denetle.'],
            ['Kişisel', 'Astsubaylıkta sizi en çok ne gururlandırır?', 'Yetiştirdiğin personelin görevini kusursuz yapması ve emanet edilen aracın ya da silahın her an hazır olması gibi somut bir şey söyle.'],
            ['Durum', 'Bakımı yapılmış görünen araç göreve çıkarken arızalandı. Ne yaparsınız?', 'Önce görevi aksatmayacak yedek aracı devreye alır, amirime bildiririm. Sonra bakım kaydını inceler, imza atılıp yapılmamış işlem varsa rapor ederim.'],
            ['Durum', 'Genç bir subayın verdiği karar tecrübenize göre hatalı. Ne yaparsınız?', 'Personelin önünde değil, özel olarak ve saygıyla görüşümü nedenleriyle sunarım. Kararı değiştirmezse ve emir hukuka uygunsa en iyi şekilde uygularım.'],
            ['Durum', 'Bir er sürekli rapor alarak görevden kaçıyor. Ne yaparsınız?', 'Önce gerçek bir sağlık ya da aile sorunu olup olmadığını konuşarak anlarım. Yoksa yazılı olarak uyarır, devam ederse disiplin sürecini başlatması için amirime bildiririm.'],
            ['Durum', 'Zimmetinizdeki bir malzeme kayıp. Ne yaparsınız?', 'Saklamam. Hemen aratır, en son kimin kullandığını kayıttan belirler ve gecikmeden amirime tutanakla bildiririm.']
        ],
        subay: [
            ['Kurum', 'Görev komutası (inisiyatif) ne demektir?', 'Komutan amacı ve sınırları verir, ast nasıl yapacağına kendisi karar verir. Şartlar değişince asıl amaca uygun davranabilmek için astın niyeti bilmesi gerekir.'],
            ['Kurum', 'İyi bir emir nasıl olmalıdır?', 'Açık, kısa ve uygulanabilir. Kim, ne, nerede, ne zaman ve neden sorularını cevaplar; verildikten sonra anlaşıldığı kontrol edilir.'],
            ['Kişisel', 'Eleştiri aldığınızda ne yaparsınız?', 'Dinler, savunmaya geçmeden anlamaya çalışırım. Haklıysa düzeltir ve ne yaptığımı bildiririm. Bir örnek ver.'],
            ['Kişisel', 'Sizce iyi bir liderin en önemli özelliği nedir?', 'Örnek olmak. Astından istediğini önce kendisi yapar, sorumluluğu üstlenir, başarıyı ekibiyle paylaşır.'],
            ['Durum', 'Birliğinizin morali çok düşük. Ne yaparsınız?', 'Sebebi yerinde öğrenirim: izin, yemek, yorgunluk, kayıp. Çözebildiğimi hemen çözer, çözemediğimi dürüstçe söylerim. Personelin arasında olur, küçük başarıları görünür kılarım.'],
            ['Durum', 'Görevi başaramayacağınızı anladınız. Ne yaparsınız?', 'Zamanında, gerçeği olduğu gibi üst komutana bildirir, elimdeki seçenekleri ve ihtiyaçlarımı sunarım. Kötü haberi geciktirmek yanlış karar verdirir.'],
            ['Durum', 'İki astsubayınız geçinemiyor ve iş aksıyor. Ne yaparsınız?', 'İkisini ayrı ayrı dinler, sonra birlikte görüşürüm. Görev beklentisini netleştirir, süre verir ve takip ederim; sürerse görev yerlerini değiştiririm.'],
            ['Güncel', 'Yapay zekânın savunmaya etkisi ne olabilir?', 'Keşif, veri analizi, lojistik ve bakım tahmininde hız kazandırır. Riski yanlış ve denetimsiz karardır; silah kullanma kararında insan sorumluluğu korunmalıdır.']
        ],
        uzman: [
            ['Kurum', 'Uzman çavuşun manga içindeki önemi nedir?', 'Manga komutanı ya da kritik silahın kullanıcısı olarak tecrübeyi sahaya taşır. Erlere örnek olur, silah ve teçhizatın her an hazır olmasını sağlar.'],
            ['Kişisel', 'Sözleşmeli çalışmak sizi endişelendirir mi?', 'Şartlarını bilerek başvurduğunu, sözleşmenin görevini iyi yapanlar için yenilendiğini ve hedefinin uzun süre hizmet etmek olduğunu söyle.'],
            ['Kişisel', 'Sivil hayattaki işinizi neden bırakmak istiyorsunuz?', 'Eski işini kötüleme. Orada kazandığın disiplini anlat, vatana hizmet ve düzenli bir meslek isteğini öne çıkar.'],
            ['Durum', 'Görevde telsiz bağlantınız kesildi. Ne yaparsınız?', 'Pil, anten ve kanalı kontrol eder, yedek kanala geçerim. Olmazsa önceden belirlenen işaret ya da haberci usulünü uygular, görevi verilen plana göre sürdürürüm.'],
            ['Durum', 'Pusuya düştünüz. İlk tepkiniz ne olur?', 'Siper alır, ateşle karşılık verir, komutanın emrini dinlerim. Yer ve yön bildirir, yaralıya ancak ateş üstünlüğü sağlanınca müdahale ederim.'],
            ['Durum', 'Emrinizdeki er silahını doldur boşalt yerinde kurallara uymadan kullanıyor. Ne yaparsınız?', 'Hemen durdurur, namluyu emniyetli yöne çevirtir, silahı boşalttırırım. Kuralı yerinde yeniden öğretir ve amirime bildiririm.']
        ],
        sozlesmeli: [
            ['Kişisel', 'Parası için mi başvurdunuz?', 'Dürüst ol: düzenli gelir önemlidir ama tek neden değildir. Askerliği sevdiğini gösteren somut bir neden söyle.'],
            ['Kurum', 'Askerlikte temizlik ve bakım neden bu kadar önemlidir?', 'Toplu yaşamda hastalığı önler, silah ve teçhizatın çalışmasını sağlar. Ayrıca kişinin disiplininin en görünen yanıdır.'],
            ['Durum', 'Gece nöbetinde sesler duyuyorsunuz. Ne yaparsınız?', 'Yerimi terk etmem, siper alıp dinler ve gözlerim. Usulüne göre "Dur, kimdir o?" diye ihtar eder, nöbetçi amirine haber veririm.'],
            ['Durum', 'Memlekette acil bir sorununuz çıktı ama izin verilmedi. Ne yaparsınız?', 'İzinsiz ayrılmam. Durumu belgesiyle amirime yeniden anlatır, sıralı amirlere usulünce iletirim.']
        ],
        msu: [
            ['Kişisel', 'Arkadaşlarınız üniversitede serbestken siz kurallı bir okulda olacaksınız. Pişman olmaz mısınız?', 'Neyi seçtiğini bildiğini göster: disiplin, arkadaşlık, garantili meslek ve hizmet. Zorlanacağını kabul et ama nedenini söyle.'],
            ['Kişisel', 'Hangi sporları yapıyorsunuz, haftada kaç gün?', 'Gerçek programını sayılarla söyle: hangi spor, kaç gün, koşu derecen. Şu an ne geliştirmeye çalıştığını ekle.'],
            ['Kurum', 'MSÜ bünyesinde hangi okullar vardır?', 'Kara, Deniz ve Hava Harp Okulları, astsubay meslek yüksekokulları ile harp enstitüleri. Rektörlük İstanbul\'dadır.'],
            ['Tarih', '57. Alay neden önemlidir?', '25 Nisan 1915\'te Arıburnu\'nda Mustafa Kemal\'in "Ben size taarruzu emretmiyorum, ölmeyi emrediyorum" emriyle savaşan alaydır. Türk askerinin fedakârlığının simgesidir.'],
            ['Durum', 'Üst sınıftan biri size uygunsuz bir şey yaptırmak istedi. Ne yaparsınız?', 'Saygıyla ama açıkça reddederim. Sürerse sınıf subayıma ya da takım komutanıma bildiririm; kurallar sınıf farkının üstündedir.'],
            ['Durum', 'Takım yarışında en yavaş kişi sizsiniz. Ne yaparsınız?', 'Bırakmam, elimden gelenin en iyisini yaparım. Yarıştan sonra eksiğimi kapatacak ek çalışma planı yapar, takımımdan destek isterim.']
        ],
        jandarma: [
            ['Kurum', 'Jandarma hangi görevlerde polisle birlikte çalışır?', 'Toplumsal olaylar, terör ve uyuşturucuyla mücadele, büyük etkinlikler ve afetler. Yetki alanı dışında görevlendirme mülki amirin kararıyla yapılır.'],
            ['Kurum', 'Jandarma trafik timleri ne yapar?', 'Jandarma sorumluluk bölgesindeki yollarda denetim, sürücü ve araç kontrolü yapar, kazalara müdahale edip tutanak düzenler.'],
            ['Kurum', 'Karakol ile ilçe jandarma komutanlığı arasındaki ilişki nedir?', 'Karakollar ilçe jandarma komutanlığına, ilçe jandarma komutanlığı il jandarma komutanlığına bağlıdır. Karakol vatandaşa en yakın birimdir.'],
            ['Mevzuat', 'Sık kullanılan temel kanunları sayınız.', '2803 (Jandarma teşkilatı), 5271 (CMK), 5237 (TCK), 2559 (PVSK), 6284 (ailenin korunması), 5442 (il idaresi), 5326 (kabahatler), 7068 (disiplin).'],
            ['Mevzuat', 'Meşru savunma nedir?', 'TCK md. 25: kendisine ya da başkasına yönelmiş haksız bir saldırıyı, o anki şartlara göre saldırıyla orantılı biçimde defetmektir. Ceza verilmez.'],
            ['Mevzuat', 'Suçüstünde vatandaş yakalama yapabilir mi?', 'Evet. CMK md. 90: suçüstü hâlinde ya da suçüstü takipte kaçma olasılığı varsa herkes geçici olarak yakalayabilir; kişi hemen kolluğa teslim edilir.'],
            ['Mevzuat', 'Konutta arama hangi şartta yapılır?', 'Kural olarak hâkim kararıyla. Gecikmesinde sakınca varsa Cumhuriyet savcısının yazılı emriyle. Konutta kolluk amirinin emri yeterli değildir (CMK md. 119).'],
            ['Mevzuat', 'Suça sürüklenen çocuğa nasıl davranılır?', '18 yaşından küçük herkes çocuktur (5395). Ayrı tutulur, kelepçe ve zincir takılmaz, avukatı zorunludur, ifadesi savcı tarafından alınır; ailesine haber verilir.'],
            ['Mevzuat', '6284 sayılı Kanun neyi düzenler?', 'Şiddet gören ya da görme tehlikesi olan kişilerin korunmasını. Koruyucu ve önleyici tedbirler içerir; gecikmesinde sakınca olan hâllerde kolluk amiri de bazı tedbirleri alabilir.'],
            ['Durum', 'Köyde düğünde havaya ateş ediliyor. Ne yaparsınız?', 'Önce can güvenliğini sağlar, ateşi durdurur, silaha el koyar, kovanları ve tanıkları tespit ederim. Genel güvenliği tehlikeye sokmak TCK 170 kapsamında suçtur; savcıya bilgi veririm.'],
            ['Durum', 'Tarlada tarihî eser bulduğunu söyleyen bir köylü geldi. Ne yaparsınız?', 'Teşekkür eder, yeri güvene alır, kazı yapılmasını engellerim. Buluntu üç gün içinde müzeye ya da mülki amire bildirilmelidir (2863 sayılı Kanun).'],
            ['Durum', 'Orman yangını ihbarı aldınız. Ne yaparsınız?', 'Orman birimine ve 112\'ye bildirir, köyleri uyarırım. Yolu itfaiyeye açık tutar, tahliyeyi yönetir, çıkış noktasını delil için korurum.'],
            ['Durum', 'Kar nedeniyle yolda mahsur kalan araçlar var. Ne yaparsınız?', 'Sayıyı ve sağlık durumlarını öğrenir, karayolları, AFAD ve 112 ile eş güdüm kurarım. Hasta, çocuk ve yaşlıları önce tahliye eder, battaniye ve sıcak içecek sağlarım.'],
            ['Güncel', 'Drone\'lar jandarmaya ne kazandırır?', 'Kırsalda hızlı arama kurtarma, kaçak ekim tespiti, trafik denetimi ve operasyon gözetlemesi. Özel hayatın gizliliğine uygun, yetkiyle kullanılır.']
        ],
        asem: [
            ['Kurum', 'Olay yeri inceleme neden ayrı bir uzmanlıktır?', 'Delil bir kez bozulursa geri gelmez. Uzman ekip delili usulüne göre bulur, kayda alır, paketler ve zinciri bozmadan laboratuvara gönderir.'],
            ['Kişisel', 'Halkla ilişkileriniz nasıldır?', 'Sabırla dinlediğini, sade konuştuğunu gösteren bir örnek ver. Jandarma vatandaşın devletle ilk karşılaştığı kişidir.'],
            ['Durum', 'Köyde herkes suçluyu biliyor ama kimse konuşmuyor. Ne yaparsınız?', 'Baskı yapmam. Muhtar ve saygın kişilerle güven kurar, tanık koruma ve gizli ihbar yollarını anlatır, delil toplamaya ağırlık veririm.'],
            ['Durum', 'Gözaltındaki kişi rahatsızlandığını söylüyor. Ne yaparsınız?', 'Numara olduğunu varsaymam. Hemen sağlık ekibi çağırır, yalnız bırakmam, durumu ve saati tutanağa geçirir, savcıya bilgi veririm.'],
            ['Durum', 'Tutanakta bir yanlışlık yaptığınızı sonradan fark ettiniz. Ne yaparsınız?', 'Tutanağı değiştirmem ya da yırtmam. Amirime bildirir, düzeltmeyi ek tutanakla ve gerekçesiyle yaparım.']
        ],
        jamyo: [
            ['Kişisel', 'Ailenizden ilk kez ayrılacaksınız. Nasıl uyum sağlarsınız?', 'Kamp, yurt ya da spor gibi bir deneyimini anlat. Düzenli iletişim, spor ve arkadaşlıkla uyum sağlayacağını söyle.'],
            ['Kurum', 'JAMYO\'da hangi dersler sizi bekliyor?', 'Kolluk hukuku, ceza ve ceza muhakemesi, silah bilgisi, ilk yardım, iletişim, beden eğitimi ve askerî eğitim. En çok hangisinin ilgini çektiğini nedeniyle söyle.'],
            ['Durum', 'Sınavdan düşük aldınız ve moraliniz bozuk. Ne yaparsınız?', 'Nedenini bulur, öğretmenimle görüşür, çalışma planımı değiştiririm. Bir dersin beni hedefimden vazgeçirmesine izin vermem.'],
            ['Durum', 'Arkadaşınız gece okuldan izinsiz çıkmak istiyor ve sizden sessiz kalmanızı bekliyor. Ne yaparsınız?', 'Vazgeçirmeye çalışırım, sonuçlarını anlatırım. Yine de çıkarsa güvenliği için nöbetçi amirine bildiririm.']
        ],
        jsga: [
            ['Kurum', 'Mülki amir ile jandarma komutanı arasındaki ilişki nedir?', 'Vali ve kaymakam ilde ve ilçede güvenlikten sorumlu amirdir; jandarma, mülki görevlerde onların emrindedir. Adli görevlerde ise savcının emrini yerine getirir.'],
            ['Kişisel', 'Bir subayın ailesine ve topluma karşı sorumluluğu nedir?', 'Özel hayatında da örnek olmak, borç ve ilişkilerinde dikkatli davranmak ve üniformanın saygınlığını korumak.'],
            ['Durum', 'Bir karakolunuzda art arda şikâyet geliyor. Ne yaparsınız?', 'Habersiz gider, kayıtları inceler, vatandaşı ve personeli ayrı dinlerim. İhmal varsa işlem yapar, eğitim eksikse tamamlar, sonucu şikâyetçiye bildiririm.'],
            ['Durum', 'Operasyonda bir personeliniz şehit oldu. İlk ne yaparsınız?', 'Önce çatışma alanını ve diğer personeli güvene alır, görevi yönetirim. Sonra üst komutana bildirir, aileye haberin usulüne uygun ve yüz yüze verilmesini sağlarım.'],
            ['Mevzuat', 'Toplantı ve gösteri yürüyüşü için izin gerekir mi?', 'Anayasa md. 34: önceden izin alınmadan, silahsız ve saldırısız yapılabilir. 2911 sayılı Kanun\'a göre mülki amirliğe en az 48 saat önce bildirim verilir.']
        ],
        juzman: [
            ['Kurum', 'Devriyenin amacı nedir?', 'Suçu işlenmeden önlemek, vatandaşa güven vermek ve olaya hızlı ulaşmak. Görünür olmak başlı başına caydırıcıdır.'],
            ['Kişisel', 'Kırsalda, imkânı az bir karakolda görev yapar mısınız?', 'Evet; jandarmanın sorumluluk alanının büyük kısmı kırsaldır. Buna hazır olduğunu gösteren bir örnek ver.'],
            ['Durum', 'Yol kontrolünde araç "dur" ihtarına uymadan kaçtı. Ne yaparsınız?', 'Plaka, tip, renk ve yönü hemen bildiririm. Takipte vatandaşın güvenliğini önde tutar, önceki noktaların önlem almasını sağlarım; yalnız kaçtığı için ateş etmem.'],
            ['Durum', 'Kaybolan bir hayvan yüzünden iki komşu tartışıyor. Ne yaparsınız?', 'Küçümsemem; kırsalda bu geçim meselesidir. İkisini sakinleştirir, dinler, kayıt ve küpe numarasını inceler, gerekirse işlem yaparım.'],
            ['Durum', 'Ekip arkadaşınız olay yerinde heyecandan donup kaldı. Ne yaparsınız?', 'Adıyla seslenip kısa ve net bir görev veririm. Güvenliği ben alırım. Olaydan sonra küçük düşürmeden konuşur, amirime bildiririm.']
        ],
        polis: [
            ['Kurum', 'KOM, TEM ve Narkotik birimleri ne yapar?', 'KOM: kaçakçılık ve organize suçlar. TEM: terörle mücadele. Narkotik: uyuşturucu suçları. Ayrıca siber suçlar için ayrı bir birim vardır.'],
            ['Kurum', 'Çevik Kuvvet\'in görevi nedir?', 'Toplantı, gösteri, spor karşılaşması ve benzeri toplumsal olaylarda düzeni sağlamak. Toplu müdahale eğitimi alır, amir emriyle ve kademeli hareket eder.'],
            ['Kurum', 'INTERPOL nedir, kırmızı bülten ne demektir?', 'Uluslararası Kriminal Polis Teşkilatı\'dır, merkezi Lyon\'dadır. Kırmızı bülten, aranan kişinin yerinin bulunup iade amacıyla geçici tutuklanması için yapılan duyurudur; tek başına tutuklama emri değildir.'],
            ['Kurum', 'Polis Haftası ne zaman kutlanır?', '10 Nisan\'ın içinde bulunduğu hafta. 10 Nisan 1845 teşkilatın kuruluş tarihidir.'],
            ['Mevzuat', 'Meşru savunma nedir?', 'TCK md. 25: kendisine ya da başkasına yönelmiş haksız bir saldırıyı, o anki şartlara göre saldırıyla orantılı biçimde defetmektir. Ceza verilmez.'],
            ['Mevzuat', 'Rüşvet ile irtikâp arasındaki fark nedir?', 'Rüşvette (TCK 252) iki taraf anlaşır. İrtikâpta (TCK 250) kamu görevlisi, nüfuzunu kullanarak kişiyi yarar sağlamaya zorlar ya da kandırır.'],
            ['Mevzuat', 'İşkence yasağının istisnası var mıdır?', 'Yoktur. Anayasa md. 17 ve TCK md. 94. Emirle yapılması kişiyi sorumluluktan kurtarmaz ve bu suçta zamanaşımı işlemez.'],
            ['Mevzuat', 'Konutta arama hangi şartta yapılır?', 'Kural olarak hâkim kararıyla. Gecikmesinde sakınca varsa Cumhuriyet savcısının yazılı emriyle. Konutta kolluk amirinin emri yeterli değildir (CMK md. 119).'],
            ['Mevzuat', 'Çocuklarla ilgili işlemlerde nelere dikkat edilir?', '18 yaşından küçük herkes çocuktur (5395). Çocuk birimi görevlendirilir, kelepçe ve zincir takılmaz, avukat zorunludur, ifadeyi savcı alır, ailesine haber verilir.'],
            ['Mevzuat', 'Toplantı ve gösteri yürüyüşü için izin gerekir mi?', 'Anayasa md. 34: önceden izin alınmadan, silahsız ve saldırısız yapılabilir. 2911 sayılı Kanun\'a göre mülki amirliğe en az 48 saat önce bildirim verilir.'],
            ['Mevzuat', 'Uyuşturucu kullanmak ile ticaretini yapmak aynı suç mudur?', 'Hayır. Ticaret TCK 188\'de, kullanmak için bulundurma TCK 191\'de düzenlenir. İkincisinde tedavi ve denetimli serbestlik öne çıkar.'],
            ['Durum', 'Kalabalıkta kaybolmuş ağlayan bir çocuk buldunuz. Ne yaparsınız?', 'Diz çöküp sakince konuşur, bulunduğumuz yerden çok uzaklaştırmam. Adını ve ailesini öğrenir, telsizle eşkâl geçer, gelen kişinin gerçekten velisi olduğunu doğrularım.'],
            ['Durum', 'İntihar etmek üzere olan biriyle karşılaştınız. Ne yaparsınız?', 'Ani hareket yapmam, güvenli mesafeden sakin ve yargılamadan konuşur, dinlerim. 112\'yi, itfaiyeyi ve müzakereciyi çağırtır, kalabalığı uzaklaştırırım.'],
            ['Durum', 'Olay yerinde basın mensupları soru soruyor. Ne yaparsınız?', 'Kibarca bilgi verme yetkimin olmadığını söyler, yetkili birime yönlendiririm. Soruşturmanın gizliliğini ve mağdurun kimliğini korurum.'],
            ['Durum', 'Yabancı bir turist kaybolduğunu anlatıyor ama dilini bilmiyorsunuz. Ne yaparsınız?', 'Sakin ve güler yüzlü olurum, çeviri uygulaması ya da merkezden dil bilen personel kullanırım. Pasaport ya da otel kartından adresini bulur, güvenle ulaşmasını sağlarım.']
        ],
        pomem: [
            ['Kişisel', 'Daha önce çalıştığınız işten ne öğrendiniz?', 'Sorumluluk, zaman yönetimi ya da insanlarla iletişim gibi polisliğe aktarılabilen bir beceri seç ve örnekle.'],
            ['Kişisel', 'Fazla mesai ve bayramda çalışma sizi zorlar mı?', 'Zorlayıcı olduğunu kabul et; herkes evindeyken güvenliği birinin sağlaması gerektiğini bildiğini söyle.'],
            ['Durum', 'Vatandaş "vergimle maaşını veriyorum" diye bağırıyor. Ne yaparsınız?', 'Kişisel algılamam, sesimi yükseltmem. Sorununu dinler, yapabileceğimi açıklar, hakaret ya da engelleme suça dönüşürse yasal işlemi yaparım.'],
            ['Durum', 'Devriye arkadaşınız görevde uyuyor. Ne yaparsınız?', 'Uyandırır ve uyarırım; ikimizin de canı tehlikededir. Rahatsızsa bildirilmesini sağlar, tekrarlarsa amirime haber veririm.'],
            ['Durum', 'Bir dükkân sahibi size ücretsiz yemek ısrar ediyor. Ne yaparsınız?', 'Teşekkür eder, ücretini ödemeden kabul etmem. Küçük ikramlar bile tarafsızlığıma gölge düşürür ve beklenti doğurur.']
        ],
        pmyo: [
            ['Kişisel', 'Polis olmak çocukluk hayaliniz miydi?', 'Gerçeği söyle. Hayal ise onu bugün hangi bilgiyle desteklediğini, sonradan karar verdiysen kararını değiştiren olayı anlat.'],
            ['Kişisel', 'Telefonunuz olmadan bir hafta geçirebilir misiniz?', 'Evet; eğitimde sınırlama olabileceğini biliyorum. Spor, kitap ve arkadaşlıkla dolduracağını söyle.'],
            ['Durum', 'Sosyal medyada üniformalı bir arkadaşınız alay konusu olan video çekiyor. Ne yaparsınız?', 'Videoyu yayınlamamasını, yayınladıysa kaldırmasını söylerim. Üniformanın saygınlığını zedeler ve disiplin suçudur; sürerse amirime bildiririm.'],
            ['Durum', 'Grup ödevinde kimse çalışmıyor. Ne yaparsınız?', 'İşi paylaştırır, tarih koyar, takip ederim. Çalışmayanla konuşur, düzelmezse öğretmenimize durumu açıkça anlatırım.']
        ],
        paem: [
            ['Kişisel', 'Amir olarak sevilmek mi, saygı görmek mi istersiniz?', 'Önce adil ve tutarlı olarak saygı görmek. Sevgi çoğu zaman bunun sonucudur; sevilmek için kuraldan ödün verilmez.'],
            ['Kurum', 'Amirin denetim görevi neleri kapsar?', 'Personelin görevde olup olmadığı, silah ve araç bakımı, tutanakların doğruluğu, vatandaşa davranış ve gözaltı işlemlerinin hukuka uygunluğu.'],
            ['Durum', 'Bir personeliniz ağır borç altında ve dalgın. Ne yaparsınız?', 'Özel olarak konuşurum. Silahlı görevde risk oluşturduğunu bilerek geçici görev değişikliği yapar, psikolojik ve sosyal destek birimine yönlendiririm.'],
            ['Durum', 'Toplumsal olayda ekibinize taş atılıyor. Müdahale emrini nasıl verirsiniz?', 'Önce personelin korunma düzenini sağlar, duyulur biçimde ihtar ederim. Suç işleyeni kalabalıktan ayırır, orantılı ve kademeli müdahale ederim; masum kişileri korurum.'],
            ['Durum', 'Üst amiriniz sizden istatistiği iyi göstermenizi istedi. Ne yaparsınız?', 'Gerçeğe aykırı belge düzenlemem; bu suçtur. Doğru rakamı ve düzeltme planımı sunar, ısrar edilirse bir üst makama yazılı bildiririm.']
        ]
    };

    // Ek sorular ana bankanın ardına eklenir; aynı soru iki kez gelmez
    const base = O2.INTERVIEW.cards;
    O2.INTERVIEW.cards = (branch, track) => {
        const list = base(branch, track), seen = new Set(list.map(c => c.q));
        const add = (key, own) => (EK[key] || []).forEach(([cat, q, a, x = {}]) => {
            if (seen.has(q)) return;
            seen.add(q);
            list.push({ cat, q, a, reported: !!x.r, tip: x.t || '', own });
        });
        add(track, true); add(branch, false); add('common', false);
        return list;
    };
    O2.INTERVIEW.extraCount = Object.values(EK).reduce((n, l) => n + l.length, 0);
})();
