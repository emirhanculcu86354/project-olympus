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
    // Kamp keşfi (js/09). Kardiyo kaydı doğrudan js/70'ten yürür.
    let onPos = null, onErr = null, poll = null, draining = null, seen = 0;
    const drain = () => draining = draining || quiet(N.trackState({ from: seen })).then(r => {
        draining = null;
        if (!r || !onPos || r.id !== 'kesif') return;
        if (r.denied && onErr) onErr({ code: 1 });
        seen = r.count;
        (r.rows || []).filter(p => p[1] === 0).forEach(p => onPos({ coords: { latitude: p[2], longitude: p[3], accuracy: p[4] }, timestamp: p[0] * 1000 }));
    });
    O2.nativeTrack = {
        start(pos, err, title = 'Keşif') {
            if (O2.runActive && O2.runActive()) { O2.toast('Önce süren kardiyo kaydını bitir', 'run'); return; }
            onPos = pos; onErr = err; seen = 0;
            quiet(N.startTrack({ id: 'kesif', kind: 'walk', title, symbol: 'figure.hiking', speed: false, voice: false, max: 8, start: Date.now(), goal: [0, 0, 0, 0], ghost: [] }));
            clearInterval(poll);
            poll = setInterval(() => { if (!document.hidden) drain(); }, 1000);
        },
        drain,
        stop() { if (!onPos) return; onPos = onErr = null; clearInterval(poll); quiet(N.trackClear()); }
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
        if (perm && perm.display === 'granted' && restAt === until && until > Date.now()) await quiet(LN.schedule({ notifications: [{ id: REST_ID, title: 'Dinlenme bitti ⚡', body: text, schedule: { at: new Date(until + 1000) }, ...(O2.soundFile('rest') ? { sound: O2.soundFile('rest') } : {}), extra: { action: '' } }] }));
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
        const load = (e, k) => { const x = e.sets[k] || {}; return e.target && e.target.isTime ? `${x.r || e.target.high || ''} sn` : `${x.w ? `${O2.fmtNum(x.w, x.w % 1 ? 1 : 0)} kg` : ''}${x.w && x.r ? ' × ' : ''}${x.r ? `${x.r}${x.w ? '' : ' tekrar'}` : ''}`; };
        const at = Math.min(ex.sets.length, doneIn(ex) + 1), after = S.exercises.slice(S.exercises.indexOf(ex) + 1).find(e => doneIn(e) < e.sets.length);
        const state = {
            title: String(S.title).split(':').pop().trim(), startedAt: S.startedAt, exercise: ex.name, setNo: at, setCount: ex.sets.length, load: load(ex, at - 1),
            done: S.exercises.reduce((a, e) => a + doneIn(e), 0), total: count(S.exercises), restSec: O2.settings().restSec, sound: O2.soundFile('rest'),
            // Süperset sırası kilit ekranından yürütülemez: sıradaki hareket gönderilmez
            next: after && !ex.ss && !after.ss ? after.name : '', nextSets: after ? after.sets.length : 1, nextLoad: after ? load(after, doneIn(after)) : ''
        };
        if (S.rest) { state.restUntil = S.rest.until; state.restStart = S.rest.until - S.rest.total * 1000; }
        const key = JSON.stringify(state);
        if (key === shown) return;
        shown = key;
        if (O2.iosPrefs().live) quiet(N.showWorkout(state));
        restNotice(S.rest ? S.rest.until : 0, `${ex.name} · Set ${at}/${ex.sets.length}`);
    };

    // Kilit ekranında ya da Dinamik Ada'da basılan düğmeler, uygulama açılınca sırayla seansa işlenir
    function replay(events) {
        if (!events || !events.length || !O2.activeSession || !O2.activeSession()) return;
        if (!O2.isPlayerOpen()) O2.resumeSession();
        const hear = navigator.vibrate, voice = O2.voice;
        O2.voice = () => { };
        let done = 0;
        events.sort((a, b) => a.t - b.t).forEach(e => {
            const S = O2.activeSession();
            if (e.type === 'skip') { if (S.rest) O2.skipRest(); return; }
            if (e.type === 'add') { if (S.rest) O2.adjustRest(15); return; }
            if (e.type !== 'set') return;
            if (S.rest) O2.skipRest();
            let i = S.exercises[S.cur].sets.findIndex(x => !x.done);
            if (i < 0) return;
            O2.completeSet(i);
            const now = O2.activeSession(), set = now.exercises.flatMap(x => x.sets).filter(x => x.done).sort((a, b) => (b.ts || 0) - (a.ts || 0))[0];
            if (set) set.ts = e.t;
            done++;
            if (now.rest) { now.rest.until = e.t + now.rest.total * 1000; if (now.rest.until <= Date.now()) O2.skipRest(); }
        });
        O2.voice = voice;
        shown = '';
        O2.onSession(O2.activeSession());
        O2.rerenderPlayer();
        if (done) O2.toast(`Kilit ekranından ${done} set işlendi`, 'check');
    }
    O2.iosReplay = replay;

    // Widget, simge kısayolu ve Siri'nin açtığı yerler
    O2.iosGo = (name) => {
        if (name === 'kamp') { window.openCampBook(); return; }
        O2.open();
        if (name === 'start') { if (O2.activeSession()) O2.resumeSession(); else O2.handleAction('start'); }
        else if (name === 'salon') O2.interviewStudio();
        else if (name === 'today') O2.acadPractice(false, 'today');
        else if (name === 'listen') O2.acadListen();
        else if (name === 'run') O2.openCardio();
        else if (name === 'sprint') O2.sprintOpen();
        else if (name === 'move') O2.moveSheet();
    };

    // ---------- Kestirmeler, Siri ve widget'tan gelenler ----------
    async function inbox() {
        // Giriş yapılmadan alınırsa buluttan gelen veri üzerine yazabilir
        if (document.hidden || typeof auth === 'undefined' || !auth.currentUser) return;
        const box = await quiet(N.takeInbox());
        if (!box) return;
        replay(box.live);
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
        else if (act) O2.iosGo(act);
    }

    // ---------- Adımlar: iPhone'un kendi sayacı (Sağlık yetkisi gerekmez, saatin adımlarını içermez) ----------
    let stepsAt = 0;
    async function syncSteps(force) {
        if (!prefs().steps || document.hidden || (!force && Date.now() - stepsAt < 10 * 60000)) return 0;
        if (!force && (typeof auth === 'undefined' || !auth.currentUser)) return 0;
        const res = await quiet(N.steps({ days: 7 }));
        if (!res || !res.days) return 0;
        stepsAt = Date.now();
        const days = {};
        res.days.forEach(d => { days[d.day] = d; });
        const before = localStorage.getItem('olympus_move_days');
        O2.moveSave(days);
        const n = localStorage.getItem('olympus_move_days') !== before ? 1 : 0;
        // Adım meydan okumaları ve hazırlık skoru eski listeyi okur
        const saved = LS.get('olympus_cardio_history', []) || [];
        res.days.forEach(d => { const tr = O2.parseDate(d.day).toLocaleDateString('tr-TR'), old = Math.max(0, ...saved.filter(x => x.date === tr).map(x => +x.val || 0)); if (d.steps > old) O2.healthApply(d.day, { steps: d.steps }); });
        if (n && O2.ui && ['today', 'progress'].includes(O2.ui.tab) && !O2.isSheetOpen()) O2.render();
        return n;
    }
    O2.iosSyncMove = () => syncSteps(true);
    O2.toggleIosSteps = async (stay) => {
        if (prefs().steps) { setPref({ steps: false }); return O2.healthSheet(); }
        const res = await quiet(N.steps({ days: 7 }));
        if (!res || !res.days) { O2.toast(res && res.available === false ? 'Bu cihazda adım sayacı yok' : 'İzin verilmedi · Ayarlar → Olympus Training → Hareket ve Fitness', 'run'); return; }
        setPref({ steps: true });
        await syncSteps(true);
        if (stay) O2.render(); else O2.healthSheet();
        O2.toast('Son 7 günün hareketi geldi', 'run');
    };

    // ---------- Face ID kilidi (ekran perdesi; verileri şifrelemez) ----------
    const prefs = () => ({ lock: false, live: true, steps: false, ...(JSON.parse(localStorage.getItem('ios_prefs') || '{}')) }); // cihaza özel, buluta yazılmaz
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
            <div class="o2-toggle-row" onclick="O2.toggleIosLive()"><div><h5>Canlı antrenman sayacı</h5><p>Kilit ekranında ve Dinamik Ada'da. Seti oradan tamamlayabilir, dinlenmeyi atlayabilirsin. Koşu ve keşifte mesafe ile tempo görünür.</p></div><span class="o2-switch ${p.live ? 'on' : ''}"></span></div>
            <div class="o2-section-head" style="margin-top:22px"><h3>Widget</h3></div>
            ${steps([['Ana ekrana basılı tut', 'Düzenle → Widget Ekle → Olympus Training. Altı widget var: Bugün, Haftalık program, Mülakat sayacı, Günün sorusu, Hızlı işlemler, Kamp sayacı'], ['Widget\'a basılı tut', 'Widget\'ı Düzenle: fazını, tarihini ya da kurumunu seç'], ['Kilit ekranına da eklenir', 'Kilit ekranına basılı tut → Özelleştir']])}
            <p style="margin:10px 2px 0;font-size:12.5px;line-height:1.5;color:var(--o2-text-2)">Program başlangıcın: ${escapeHTML((O2.parseDate(LS.raw('olympus_start_date', '')) || new Date()).toLocaleDateString('tr-TR'))}. Ertelediğin günler widget'a yansımaz.</p>
            <div class="o2-section-head" style="margin-top:22px"><h3>Siri ve Kestirmeler</h3></div>
            <p style="margin:0 2px;font-size:14px;line-height:1.6;color:var(--o2-text-2)">"Olympus Training su ekle" ya da "Olympus Training antrenmanı başlat" diyebilirsin. Aynı eylemler Kestirmeler uygulamasında da var.</p>
            <button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:16px" onclick="O2.healthSheet()">${I('heart')}Sağlık verisini bağla</button>`);
    };
    O2.healthSheet = () => {
        const last = LS.get('oly2_health_shortcut', 0);
        O2.sheet('Hareket ve sağlık verisi', `
            <div class="o2-toggle-row" onclick="O2.toggleIosSteps()"><div><h5>Hareketim otomatik gelsin</h5><p>Adım, mesafe, kat ve yürüme süresini iPhone'un kendi sayacından okur. Kurulum gerekmez, bir kez izin sorulur.</p></div><span class="o2-switch ${prefs().steps ? 'on' : ''}"></span></div>
            <div class="o2-section-head"><h3>Hangi veri nereden geliyor?</h3></div>
            <div class="o2-card" style="padding:4px 16px"><div class="o2-list">${[
                ['Adım, mesafe, kat', 'Telefonun sayacı', 'Kendiliğinden'],
                ['Egzersiz', 'Yürüme, koşu ve bisiklet telefondan; salon seansı Olympus\'tan', 'Kendiliğinden'],
                ['Hareket (kcal)', 'Adımların, kilon ve seanslarından hesaplanır', 'Tahmini'],
                ['Sağlık\'taki kalori, uyku, nabız', 'Aşağıdaki kestirmeyle', 'Bir kez kurulur']
            ].map(([a, b, c]) => `<div class="o2-row"><div class="o2-row-main"><h5>${a}</h5><p style="white-space:normal">${b}</p></div><div class="o2-row-end">${c}</div></div>`).join('')}</div></div>
            ${last ? `<p style="margin:12px 2px 0;font-size:14px;color:var(--o2-text-2)"><b>Son Sağlık aktarımı: ${new Date(last).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</b></p>` : ''}
            <div class="o2-section-head"><h3>1. Kestirmeyi kur</h3></div>
            ${steps([
                ['Kestirmeler → sağ üstteki +', 'Boş bir kestirme açılır. Adını "Olympus Sağlık" yap.'],
                ['"Sağlık Örneklerini Bul" ekle', 'Aramaya "Sağlık" yaz, eyleme dokun. Türü <b>Aktif Enerji</b> yap, Başlangıç Tarihi "bugün" olsun.'],
                ['"Sağlık verisi gönder" ekle', 'Aramaya "Olympus" yaz. Kutudaki oku açıp <b>Aktif kalori</b> alanına dokun, klavyenin üstündeki "Sağlık Örnekleri"ni seç.'],
                ['▶ düğmesine bas', 'İzin sorulursa hepsine İzin Ver. "Olympus\'a 1 değer gönderildi" yazmalı.']
            ])}
            <p style="margin:12px 2px 0;font-size:14px;line-height:1.55;color:var(--o2-text-2)"><b>Uyku, nabız ve egzersiz için</b> 2. adımı aynı kestirmede tekrarla, türü değiştir (Uyku, Dinlenme Kalp Atış Hızı, Egzersiz Dakikası) ve gönderme kutusunda kendi alanına bağla. Gönderme kutusu en altta kalsın. Sağlık uygulamasında o veri yoksa kestirme de getiremez; saatinin verisi için Huawei Health\'in Apple Sağlık\'a yazmasına izin vermelisin.</p>
            <div class="o2-section-head" style="margin-top:22px"><h3>2. Her açılışta kendiliğinden gelsin</h3></div>
            ${steps([
                ['Kestirmeler → Otomasyon → +', '"Uygulama"yı seç, listeden <b>Olympus Training</b>\'i işaretle, "Açıldığında" kalsın.'],
                ['"Hemen Çalıştır"ı seç', 'Böylece her seferinde onay sormaz.'],
                ['"Olympus Sağlık" kestirmesini seç', 'Olympus\'u her açtığında veriler birkaç saniye içinde güncellenir. Telefon o an açık olduğundan kilit sorunu da olmaz.']
            ])}
            <button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:16px" onclick="location.href='shortcuts://create-shortcut'">Kestirmeler'i aç</button>
            <button class="o2-link" style="display:block;margin:14px auto 0" onclick="O2.healthConnect()">Doğrudan bağlan (ücretli geliştirici hesabı)</button>`);
    };

    document.addEventListener('DOMContentLoaded', () => {
        lock();
        if (!O2.activeSession || !O2.activeSession()) quiet(N.endWorkout()); // yarıda kapanmış uygulamadan kalan sayaç
        if (typeof auth !== 'undefined') auth.onAuthStateChanged(u => { if (u) [4000, 12000].forEach(t => setTimeout(() => { inbox(); syncSteps(); }, t)); }); // bulut eşitlemesinden sonra
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) { hiddenAt = Date.now(); return; }
            if (hiddenAt && Date.now() - hiddenAt > 60000) lock(); else ask();
            if (onPos) drain();
            syncSteps();
            inbox();
            [5000, 12000].forEach(t => setTimeout(inbox, t)); // "uygulama açılınca" otomasyonu birkaç saniye sürer
            setTimeout(inbox, 1500); // simge kısayolu, uygulama öne geldikten hemen sonra yazılır
        });
    });
})();
