// Olympus — yalnızca iPhone uygulamasında çalışan özellikler. Swift karşılığı: ios/App/App/OlympusNative.swift
(function () {
    const O2 = window.O2 = window.O2 || {};
    if (!O2.isIOSApp || !O2.isIOSApp()) return;
    const LS = O2.LS;
    const I = (n, c) => O2.icon(n, c);
    const plugins = window.Capacitor.Plugins || {};
    const N = plugins.OlympusNative || (window.Capacitor.registerPlugin && window.Capacitor.registerPlugin('OlympusNative'));
    if (!N) return;
    const quiet = (p) => Promise.resolve(p).catch(e => { console.warn('iPhone özelliği çalışmadı:', e && e.message || e); return null; });

    // ---------- Titreşim: iOS'ta navigator.vibrate yok ----------
    try {
        Object.defineProperty(navigator, 'vibrate', {
            configurable: true,
            value: (p) => {
                const list = [].concat(p), max = Math.max(...list, 0);
                if (max) quiet(N.haptic({ kind: list.length >= 3 ? 'success' : max >= 60 ? 'heavy' : max >= 20 ? 'medium' : 'light' }));
                return true;
            }
        });
    } catch (e) { }

    // ---------- Koşu: ekran kapalıyken de konum ----------
    let onPos = null, onErr = null, poll = null, draining = null;
    const drain = () => draining = draining || quiet(N.takePoints()).then(r => {
        draining = null;
        if (!r || !onPos) return;
        if (r.denied && onErr) onErr({ code: 1 });
        (r.points || []).forEach(p => onPos({ coords: { latitude: p.lat, longitude: p.lon, accuracy: p.acc }, timestamp: p.t }));
    });
    O2.nativeTrack = {
        start(pos, err) { onPos = pos; onErr = err; quiet(N.startTrack()); clearInterval(poll); poll = setInterval(() => { if (!document.hidden) drain(); }, 1000); },
        drain,
        stop() { if (!onPos) return; onPos = onErr = null; clearInterval(poll); quiet(N.stopTrack()); }
    };

    // ---------- Antrenman: kilit ekranı, Dinamik Ada ve dinlenme bildirimi ----------
    const REST_ID = 880001;
    let shown = '', restAt = 0;
    const LN = plugins.LocalNotifications;
    async function restNotice(until, text) {
        if (!LN || restAt === until) return;
        restAt = until;
        await quiet(LN.cancel({ notifications: [{ id: REST_ID }] }));
        if (!until || restAt !== until) return;
        let perm = await quiet(LN.checkPermissions());
        if (perm && /^prompt/.test(perm.display)) perm = await quiet(LN.requestPermissions());
        // Uygulama açıkken sayaç kendi sesini verip bunu iptal eder; o yüzden bir saniye pay var
        if (perm && perm.display === 'granted' && restAt === until && until > Date.now()) await quiet(LN.schedule({ notifications: [{ id: REST_ID, title: 'Dinlenme bitti ⚡', body: text, schedule: { at: new Date(until + 1000) }, extra: { action: '' } }] }));
    }
    O2.onSession = (S) => {
        if (!S || S.endedAt) {
            if (shown) quiet(N.endWorkout());
            shown = '';
            restNotice(0);
            return;
        }
        const count = (list) => list.reduce((a, e) => a + e.sets.length, 0), doneIn = (e) => e.sets.filter(x => x.done).length;
        let ex = S.exercises[S.cur];
        // Dinlenirken sıradaki işi göster
        if (S.rest && doneIn(ex) === ex.sets.length && S.exercises[S.cur + 1]) ex = S.exercises[S.cur + 1];
        const at = Math.min(ex.sets.length, doneIn(ex) + 1), set = ex.sets[at - 1] || {};
        const detail = `Set ${at}/${ex.sets.length}${set.w ? ` · ${set.w} kg` : ''}${set.r ? ` × ${set.r}` : ''}`;
        const state = { title: String(S.title).split(':').pop().trim(), startedAt: S.startedAt, exercise: ex.name, detail, done: S.exercises.reduce((a, e) => a + doneIn(e), 0), total: count(S.exercises) };
        if (S.rest) state.restUntil = S.rest.until;
        const key = JSON.stringify(state);
        if (key === shown) return;
        shown = key;
        if (O2.iosPrefs().live) quiet(N.showWorkout(state));
        restNotice(S.rest ? S.rest.until : 0, `${ex.name} · ${detail}`);
    };

    // ---------- Kestirmeler, Siri ve widget'tan gelenler ----------
    async function inbox() {
        // Giriş yapılmadan alınırsa buluttan gelen veri üzerine yazabilir
        if (document.hidden || typeof auth === 'undefined' || !auth.currentUser) return;
        const box = await quiet(N.takeInbox());
        if (!box) return;
        let n = 0;
        Object.entries(box.health || {}).forEach(([day, v]) => { n += O2.healthApply(day, v); });
        if (n) LS.set('oly2_health_shortcut', Date.now());
        const ml = (box.water || {})[O2.dayKey()] || 0;
        if (ml) O2.addWater(ml);
        if (n || ml) {
            O2.toast([n && `${n} sağlık verisi`, ml && `${O2.fmtNum(ml)} ml su`].filter(Boolean).join(' ve ') + ' eklendi', n ? 'heart' : 'drop');
            if (O2.ui && ['today', 'progress'].includes(O2.ui.tab) && !O2.isSheetOpen()) O2.render();
        }
        const act = box.start ? 'start' : box.action;
        if (act === 'water') { O2.addWater(250); O2.toast('250 ml su eklendi', 'drop'); O2.render(); }
        else if (act === 'start') { O2.open(); O2.handleAction('start'); }
        else if (act === 'salon') { O2.open(); O2.interviewStudio(); }
        else if (act === 'today') { O2.open(); O2.acadPractice(false, 'today'); }
    }

    // Hazır kestirmenin açtığı bağlantı: olympus://saglik?d=<bölümler>. Her bölüm "##ad" ile başlar, altında satır satır örnekler vardır.
    const num = (t) => { const x = String(t).replace(/[^\d.,]/g, ''); return parseFloat(/^\d{1,3}(\.\d{3})+$/.test(x) ? x.replace(/\./g, '') : x.includes(',') ? x.replace(/\./g, '').replace(',', '.') : x) || 0; };
    const hours = (t) => {
        t = String(t);
        const c = t.match(/(\d+):(\d+)(?::(\d+))?/);
        if (c) return c[3] !== undefined ? +c[1] + c[2] / 60 + c[3] / 3600 : c[1] / 60 + c[2] / 3600;
        const h = t.match(/([\d.,]+)\s*(?:sa|h)/i), m = t.match(/([\d.,]+)\s*(?:dk|dak|min)/i);
        return h || m ? (h ? num(h[1]) : 0) + (m ? num(m[1]) / 60 : 0) : num(t) / 3600;
    };
    // Telefon ve saat aynı adımı ayrı ayrı yazar: kaynak başına topla, en yükseğini al
    const bySource = (vals, src) => { const o = {}; vals.forEach((v, i) => { const k = src[i] || '-'; o[k] = (o[k] || 0) + num(v); }); return Math.max(0, ...Object.values(o)); };
    O2.healthParse = (url) => {
        let d = '';
        try { d = new URL(url.replace(/^olympus:\/\//, 'https://x/')).searchParams.get('d') || ''; } catch (e) { return {}; }
        const sec = {};
        d.split('##').slice(1).forEach(p => { const [k, ...rows] = p.split(/\r?\n/); sec[k.trim()] = rows.map(x => x.trim()).filter(Boolean); });
        const g = (k) => sec[k] || [], last = (k) => num(g(k).slice(-1)[0] || 0), v = {};
        v.steps = bySource(g('adim'), g('adim-kaynak'));
        v.kcal = bySource(g('kalori'), g('kalori-kaynak'));
        v.rhr = last('nabiz');
        v.weight = last('kilo');
        const asleep = {};
        g('uyku').forEach((t, i) => { if (/uyanık|awake|yatak|bed/i.test(g('uyku-tur')[i] || '')) return; const k = g('uyku-kaynak')[i] || '-'; asleep[k] = (asleep[k] || 0) + hours(t); });
        v.sleep = Math.round(Math.max(0, ...Object.values(asleep)) * 10) / 10;
        return v;
    };
    O2.healthImport = (url) => {
        const v = O2.healthParse(url), n = O2.healthApply(O2.dayKey(), v);
        if (!n) { O2.toast('Kestirme çalıştı ama değer gelmedi · Sağlık iznini kontrol et', 'heart'); return; }
        LS.set('oly2_health_shortcut', Date.now());
        O2.toast([v.steps && `${O2.fmtNum(v.steps)} adım`, v.sleep && `${O2.fmtNum(v.sleep, 1)} sa uyku`, v.rhr && `${Math.round(v.rhr)} nabız`, v.weight && `${O2.fmtNum(v.weight, 1)} kg`].filter(Boolean).slice(0, 3).join(' · ') + ' geldi', 'heart');
        O2.render();
    };

    // ---------- Face ID kilidi (ekran perdesi; verileri şifrelemez) ----------
    const prefs = () => ({ lock: false, live: true, ...(JSON.parse(localStorage.getItem('ios_prefs') || '{}')) }); // cihaza özel, buluta yazılmaz
    O2.iosPrefs = prefs;
    const setPref = (p) => localStorage.setItem('ios_prefs', JSON.stringify({ ...prefs(), ...p }));
    let curtain = null, hiddenAt = 0, asking = false;
    async function ask() {
        if (asking || !curtain) return;
        asking = true;
        const r = await quiet(N.unlock());
        asking = false;
        // Telefonda hiç parola yoksa kullanıcı dışarıda kalmasın
        if (r && (r.ok || r.available === false)) { curtain.remove(); curtain = null; }
    }
    function lock() {
        if (!prefs().lock || curtain) return;
        curtain = document.createElement('div');
        curtain.id = 'ios-lock';
        curtain.innerHTML = '<img src="assets/olympus-training-mark.svg" alt="" width="84" height="84"><h2>Olympus kilitli</h2><button type="button">Kilidi aç</button>';
        curtain.querySelector('button').onclick = ask;
        document.body.appendChild(curtain);
        if (!document.hidden) ask();
    }
    O2.toggleIosLock = async () => {
        const r = await quiet(N.unlock());
        if (!r || !r.ok) { O2.toast(r && r.available === false ? 'Önce iPhone\'da Face ID ya da parola kur' : 'Doğrulanamadı', 'bolt'); return; }
        setPref({ lock: !prefs().lock });
        O2.iosFeaturesSheet();
    };
    O2.toggleIosLive = () => { setPref({ live: !prefs().live }); if (!prefs().live) quiet(N.endWorkout()); shown = ''; O2.iosFeaturesSheet(); };

    // ---------- Ekranlar ----------
    const steps = (list) => `<div class="o2-card" style="padding:4px 16px"><div class="o2-list">${list.map(([t, d], i) => `<div class="o2-row"><div class="o2-row-idx">${i + 1}</div><div class="o2-row-main"><h5 style="white-space:normal">${t}</h5><p style="white-space:normal">${d}</p></div></div>`).join('')}</div></div>`;
    O2.iosFeaturesSheet = () => {
        const p = prefs();
        O2.sheet('iPhone özellikleri', `
            <div class="o2-toggle-row" onclick="O2.toggleIosLock()"><div><h5>Face ID kilidi</h5><p>Uygulama açılırken ve bir dakikadan uzun ara verince sorar.</p></div><span class="o2-switch ${p.lock ? 'on' : ''}"></span></div>
            <div class="o2-toggle-row" onclick="O2.toggleIosLive()"><div><h5>Canlı antrenman sayacı</h5><p>Kilit ekranında ve Dinamik Ada'da hareket, set ve dinlenme süresi.</p></div><span class="o2-switch ${p.live ? 'on' : ''}"></span></div>
            <div class="o2-section-head" style="margin-top:22px"><h3>Widget</h3></div>
            ${steps([['Ana ekrana basılı tut', 'Düzenle → Widget Ekle → Olympus Training'], ['Widget\'a basılı tut', 'Widget\'ı Düzenle: fazını, program başlangıcını ve mülakat tarihini seç'], ['Kilit ekranına da eklenir', 'Kilit ekranına basılı tut → Özelleştir']])}
            <p style="margin:10px 2px 0;font-size:12.5px;line-height:1.5;color:var(--o2-text-2)">Program başlangıcın: ${escapeHTML((O2.parseDate(LS.raw('olympus_start_date', '')) || new Date()).toLocaleDateString('tr-TR'))}. Ertelediğin günler widget'a yansımaz.</p>
            <div class="o2-section-head" style="margin-top:22px"><h3>Siri ve Kestirmeler</h3></div>
            <p style="margin:0 2px;font-size:14px;line-height:1.6;color:var(--o2-text-2)">"Olympus Training su ekle" ya da "Olympus Training antrenmanı başlat" diyebilirsin. Aynı eylemler Kestirmeler uygulamasında da var.</p>
            <button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:16px" onclick="O2.healthSheet()">${I('heart')}Sağlık verisini bağla</button>`);
    };
    O2.healthSheet = () => {
        const last = LS.get('oly2_health_shortcut', 0);
        O2.sheet('Apple Sağlık', `
            <div class="o2-card o2-card-glow" style="margin-bottom:14px"><div class="o2-coach"><div class="o2-backup-orb ${last ? 'on' : ''}">${I('heart')}</div>
                <div style="flex:1"><h4>${last ? 'Veri geliyor' : 'Henüz veri gelmedi'}</h4><p>${last ? `Son aktarım: ${new Date(last).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'Ücretsiz kurulum Apple Sağlık\'a doğrudan bağlanamıyor. Veriyi Kestirmeler uygulaması getirir; bir kez kurman yeterli.'}</p></div></div></div>
            <div class="o2-section-head"><h3>Adım sayısını bağla</h3></div>
            ${steps([
                ['Kestirmeler uygulamasını aç', 'Sağ üstteki + işaretine dokun. Boş bir kestirme açılır.'],
                ['Arama kutusuna "Sağlık" yaz', '"Sağlık Örneklerini Bul" eylemine dokun. Ekrana bir kutu eklenir.'],
                ['Kutudaki filtreleri ayarla', '"Tür" yanındaki değere dokunup Adımlar\'ı seç. "Başlangıç Tarihi" satırını "bugün" yap.'],
                ['Aramaya "Olympus" yaz', '"Sağlık verisi gönder" eylemine dokun. İlk kutunun altına eklenir.'],
                ['Kutudaki "Adım" alanına dokun', 'Klavyenin üstünde beliren "Sağlık Örnekleri" değişkenini seç. Alanları görmüyorsan kutudaki oka dokun.'],
                ['Sağ alttaki ▶ düğmesine bas', 'Sağlık izni sorulursa İzin Ver. "Olympus\'a 1 değer gönderildi" yazmalı.'],
                ['Olympus\'u aç', 'Birkaç saniye içinde "sağlık verisi eklendi" bildirimi çıkar.']
            ])}
            <p style="margin:12px 2px 0;font-size:13px;line-height:1.55;color:var(--o2-text-2)"><b>Adım iki katı görünüyorsa</b> telefon ve saat ayrı ayrı sayıyordur: 3. adımda "Filtre Ekle" ile Kaynak olarak yalnız birini seç.</p>
            <div class="o2-section-head" style="margin-top:22px"><h3>Her gün kendiliğinden</h3></div>
            ${steps([
                ['Kestirmeler → alttaki Otomasyon', '+ → Günün Saati → örneğin 22:00 → Her Gün'],
                ['"Hemen Çalıştır"ı seç', 'Böylece her akşam onay sormaz.'],
                ['Az önceki kestirmeni seç', 'Telefon o saatte kilitliyse Sağlık verisi okunamayabilir; telefonu kullandığın bir saat seç.']
            ])}
            <p style="margin:12px 2px 0;font-size:13px;line-height:1.55;color:var(--o2-text-2)">Uyku, nabız ve kilo için aynı kestirmeye yeni bir "Sağlık Örneklerini Bul" ekleyip (Tür: Dinlenme Kalp Atış Hızı, Ağırlık…) "Sağlık verisi gönder" kutusundaki ilgili alana bağla. Uykuyu elle girmek daha kolaydır.</p>
            <button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:16px" onclick="location.href='shortcuts://create-shortcut'">Kestirmeler'i aç</button>
            <button class="o2-link" style="display:block;margin:14px auto 0" onclick="O2.healthConnect()">Doğrudan bağlanmayı dene (ücretli geliştirici hesabı)</button>`);
    };

    document.addEventListener('DOMContentLoaded', () => {
        lock();
        if (!O2.activeSession || !O2.activeSession()) quiet(N.endWorkout()); // yarıda kapanmış uygulamadan kalan sayaç
        if (typeof auth !== 'undefined') auth.onAuthStateChanged(u => { if (u) setTimeout(inbox, 4000); }); // bulut eşitlemesinden sonra
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) { hiddenAt = Date.now(); return; }
            if (hiddenAt && Date.now() - hiddenAt > 60000) lock(); else ask();
            if (onPos) drain();
            inbox();
            setTimeout(inbox, 1500); // simge kısayolu, uygulama öne geldikten hemen sonra yazılır
        });
    });
})();
