// Olympus — mesafe koşusu: 400 m gibi bir hedefte süreyi kendisi durdurur.
// iPhone uygulamasında ölçüm Swift'te yapılır (ekran kapalıyken de sürer): ios/App/App/SprintMeter.swift, aynı hesap.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS, $ = (id) => document.getElementById(id), I = (n) => O2.icon(n), esc = (v) => escapeHTML(v);
    const rad = Math.PI / 180;

    class Meter {
        constructor(target, factor, start) { Object.assign(this, { target, factor, start, meters: 0, splits: [], finish: null, last: null }); }
        static distance(a, b) { const x = (b.lon - a.lon) * rad * Math.cos((a.lat + b.lat) / 2 * rad), y = (b.lat - a.lat) * rad; return Math.hypot(x, y) * 6371000; }
        // s: { t (sn), lat, lon, acc, speed (m/sn, yoksa -1), speedAcc }
        add(s) {
            if (this.finish !== null) return;
            const a = this.last;
            if (!a) { this.last = s; return; }
            if (s.t <= a.t) return;
            this.last = s;
            if (s.t <= this.start) return;
            const from = Math.max(a.t, this.start), dt = s.t - from, whole = s.t - a.t;
            const fine = (x) => x.speed >= 0 && x.speedAcc >= 0 && x.speedAcc <= 1.5;
            let step;
            if (fine(s)) {
                const v0 = fine(a) && whole < 4 ? a.speed : s.speed;
                step = (v0 + s.speed) / 2 * dt;
                if (s.speed < .3 && v0 < .3) step = 0;
            } else step = s.acc <= 25 ? Math.min(Meter.distance(a, s), 12 * whole) * dt / whole : 0;
            step *= this.factor;
            if (!(step > 0)) return;
            const before = this.meters;
            this.meters += step;
            const time = (m) => from + (m - before) / step * dt - this.start;
            while ((this.splits.length + 1) * 100 <= Math.min(this.meters, this.target)) this.splits.push(time((this.splits.length + 1) * 100));
            if (this.meters >= this.target) { this.finish = time(this.target); this.meters = this.target; }
        }
    }
    O2.SprintMeter = Meter;

    // ==========================================
    // 🏁 EKRAN
    // ==========================================
    const DIST = [100, 200, 400, 800, 1000, 1500, 3000, 5000];
    const cfg = () => ({ target: 400, factor: 1, wait: 5, ...(LS.get('oly2_sprint', {}) || {}) });
    const setCfg = (p) => LS.set('oly2_sprint', { ...cfg(), ...p });
    const native = () => O2.isIOSApp && O2.isIOSApp() && window.Capacitor.Plugins.OlympusNative;
    const clock = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${String(Math.floor(r)).padStart(2, '0')},${Math.floor(r * 10 % 10)}`; };
    const name = (m) => m >= 1000 && m % 500 === 0 ? `${O2.fmtNum(m / 1000, m % 1000 ? 1 : 0)} km` : `${m} m`;
    const past = (m) => O2.sessions().filter(s => s.sprint === m).sort((a, b) => a.timeSec - b.timeSec);
    let R = null, el = null;

    O2.sprintOpen = (target) => {
        if (!navigator.geolocation && !native()) return O2.toast('Bu cihaz konum servisini desteklemiyor', 'run');
        if (target) setCfg({ target });
        O2.closeSheet(true);
        if (!el) { el = document.createElement('div'); el.id = 'o2-sprint'; $('oly2-screen').appendChild(el); }
        el.className = 'o2-studio o2-sprint';
        if (O2.markLayer) O2.markLayer();
        R = { mode: 'ready', acc: null, n: 0 };
        arm();
        draw();
    };
    O2.isSprintOpen = () => !!el && !el.classList.contains('hidden');
    O2.sprintClose = () => {
        if (!R) return;
        if (R.mode === 'run' && !confirm('Koşu bitmeden kapatılsın mı?')) return;
        disarm();
        R = null;
        el.className = 'o2-studio hidden';
        el.innerHTML = '';
        O2.render();
    };
    // GPS başlamadan ısıtılır: ilk saniyelerin ölçümü zayıftır
    function arm() {
        const N = native(), my = R;
        if (N) {
            N.sprintArm().catch(e => console.warn('Konum başlatılamadı:', e));
            R.poll = setInterval(async () => {
                if (R !== my || document.hidden) return;
                const s = await N.sprintState().catch(() => null);
                if (!s || R !== my) return;
                if (s.denied) R.denied = true;
                R.acc = s.acc > 0 ? s.acc : null;
                if (R.mode === 'run') { R.m = s.meters; R.splits = s.splits || []; if (s.finish > 0) return done(s.finish); }
                tick();
            }, 300);
        } else {
            R.watch = navigator.geolocation.watchPosition(p => {
                if (R !== my) return;
                const c = p.coords;
                R.acc = c.accuracy;
                if (R.meter && R.mode === 'run') {
                    R.meter.add({ t: p.timestamp / 1000, lat: c.latitude, lon: c.longitude, acc: c.accuracy, speed: c.speed === null || Number.isNaN(c.speed) ? -1 : c.speed, speedAcc: c.accuracy <= 20 ? .5 : 9 });
                    R.m = R.meter.meters; R.splits = R.meter.splits;
                    if (R.meter.finish !== null) return done(R.meter.finish);
                }
                tick();
            }, e => { if (R === my && e.code === 1) { R.denied = true; draw(); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
            R.poll = setInterval(tick, 100);
        }
        if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(l => { if (R === my) R.lock = l; else l.release(); }).catch(() => { });
    }
    function disarm() {
        const N = native();
        clearInterval(R.poll); clearTimeout(R.count);
        if (N) N.sprintStop().catch(() => { }); else if (R.watch !== undefined) navigator.geolocation.clearWatch(R.watch);
        if (R.lock) R.lock.release().catch(() => { });
    }
    const ready = () => R.acc !== null && R.acc <= 12;
    const gps = () => R.denied ? 'Konum izni kapalı. Ayarlar\'dan Olympus\'a "Uygulamayı Kullanırken" ve "Tam Konum" izni ver.' : R.acc === null ? 'GPS aranıyor. Açık havada birkaç saniye bekle.' : ready() ? `GPS hazır, ±${Math.round(R.acc)} m` : `GPS zayıf, ±${Math.round(R.acc)} m. Biraz bekle, telefon gökyüzünü görsün.`;

    function draw() {
        const c = cfg(), top = (t, s) => `<header class="o2-st-head"><button class="o2-icon-btn" onclick="O2.sprintClose()" aria-label="Kapat">${I('close')}</button><div><strong>${t}</strong><small id="o2-sp-gps">${s}</small></div><span></span></header>`;
        if (R.mode === 'ready') {
            const best = past(c.target)[0];
            el.innerHTML = `${top('Mesafe koşusu', gps())}
            <main class="o2-st-body"><h1 class="o2-sp-title">${name(c.target)}</h1>
                <p class="o2-st-lead">Mesafe dolunca süre kendisi durur, sesle haber verir.${best ? ` En iyin <b>${clock(best.timeSec)}</b>.` : ''}</p>
                <div class="o2-sp-dist">${DIST.map(d => `<button class="${d === c.target ? 'active' : ''}" onclick="O2.sprintSet(${d})">${name(d)}</button>`).join('')}</div>
                <div class="o2-toggle-row" onclick="O2.sprintWait()"><div><h5>Geri sayım</h5><p>Telefonu cebine koyman için</p></div><span class="o2-link">${c.wait} sn</span></div>
                <p class="o2-sp-note">GPS'in payı 400 metrede birkaç metredir. Pistte koşuyorsan ilk denemeden sonra "çizgiye göre ayarla" ile kendi telefonuna uydur; sonraki koşular daha isabetli olur.${c.factor !== 1 ? ` Şu anki ayar: %${O2.fmtNum((c.factor - 1) * 100, 1)}. <button class="o2-link" onclick="O2.sprintReset()">Sıfırla</button>` : ''}</p>
            </main>
            <footer class="o2-st-foot"><button class="o2-btn o2-btn-gold" onclick="O2.sprintGo()">${I('play')}Başlat</button></footer>`;
        } else if (R.mode === 'count') {
            el.innerHTML = `${top(name(c.target), gps())}<main class="o2-st-body o2-sp-mid"><strong class="o2-sp-big" id="o2-sp-c"></strong><p class="o2-st-lead">Hazır ol</p></main><footer class="o2-st-foot"><button class="o2-btn o2-btn-ghost" onclick="O2.sprintCancel()">Vazgeç</button></footer>`;
        } else if (R.mode === 'run') {
            el.innerHTML = `${top(name(R.target), gps())}<main class="o2-st-body o2-sp-mid">
                <div class="o2-sp-ring">${O2.ring({ pct: 0, size: 290, stroke: 16, center: '<strong id="o2-sp-t">0:00,0</strong><span id="o2-sp-m"></span>' })}</div>
                <div class="o2-sp-splits" id="o2-sp-s"></div></main>
            <footer class="o2-st-foot"><button class="o2-btn o2-btn-ghost" onclick="O2.sprintCancel()">Bırak</button></footer>`;
        } else {
            const r = R.res, prev = past(R.target).filter(x => x.id !== r.id)[0], diff = prev ? r.timeSec - prev.timeSec : 0;
            el.innerHTML = `${top('Bitti', name(R.target))}<main class="o2-st-body"><div class="o2-st-result">
                <strong class="o2-sp-big">${clock(r.timeSec)}</strong>
                <h2>${!prev ? 'İlk derecen kaydedildi' : diff < 0 ? `${O2.fmtNum(-diff, 1)} saniyeyle yeni rekor` : `En iyinden ${O2.fmtNum(diff, 1)} saniye yavaş`}</h2></div>
                ${r.laps.length > 1 ? `<div class="o2-card o2-sp-laps">${r.laps.map((t, i) => { const lap = t - (r.laps[i - 1] || 0), max = Math.max(...r.laps.map((x, k) => x - (r.laps[k - 1] || 0))); return `<div><span>${(i + 1) * 100} m</span><i><em style="width:${lap / max * 100}%"></em></i><b>${O2.fmtNum(lap, 1)}</b></div>`; }).join('')}</div>` : ''}
                <div class="o2-section-head"><h3>Çizgiye göre ayarla</h3></div>
                <p class="o2-sp-note" style="margin-top:0">Pistte koştuysan: "Bitti" sesini duyduğunda bitiş çizgisine göre neredeydin?</p>
                <div class="o2-stepper" style="margin-top:12px"><button onclick="O2.sprintShift(-1)" aria-label="Bir metre önce">${I('minus')}</button><span id="o2-sp-shift">Tam çizgide</span><button onclick="O2.sprintShift(1)" aria-label="Bir metre sonra">${I('plus')}</button></div>
            </main><footer class="o2-st-foot"><button class="o2-btn o2-btn-ghost" onclick="O2.sprintDelete()">Sil</button><button class="o2-btn o2-btn-gold" onclick="O2.sprintDone()">Tamam</button></footer>`;
        }
        tick();
    }
    function tick() {
        if (!R || !O2.isSprintOpen()) return;
        const g = $('o2-sp-gps'); if (g && R.mode !== 'end') g.textContent = gps();
        if (R.mode === 'run') {
            const t = $('o2-sp-t'), m = R.m || 0;
            if (!t) return;
            t.textContent = clock(Math.max(0, Date.now() / 1000 - R.start));
            $('o2-sp-m').textContent = `${Math.floor(m)} / ${R.target} M`;
            const bar = el.querySelector('.o2-ring-bar');
            if (bar) { const len = 2 * Math.PI * bar.r.baseVal.value; bar.style.strokeDasharray = len; bar.style.strokeDashoffset = len * (1 - Math.min(1, m / R.target)); }
            if ((R.splits || []).length !== R.shown) { R.shown = (R.splits || []).length; $('o2-sp-s').innerHTML = (R.splits || []).slice(-3).map((x, i, a) => `<span>${(R.shown - a.length + i + 1) * 100} m <b>${clock(x)}</b></span>`).join(''); }
        }
    }
    O2.sprintSet = (d) => { setCfg({ target: d }); O2.haptic(8); draw(); };
    O2.sprintWait = () => { setCfg({ wait: { 3: 5, 5: 10, 10: 3 }[cfg().wait] || 5 }); draw(); };
    O2.sprintReset = () => { setCfg({ factor: 1 }); draw(); };
    let audio = null;
    const beep = (f, d = .15) => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.35, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + d); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + d); } catch (e) { } };
    O2.sprintGo = () => {
        if (R.denied) return O2.toast('Önce konum izni ver', 'run');
        if (!ready() && !confirm('GPS henüz hazır değil, ölçüm şaşabilir. Yine de başlatılsın mı?')) return;
        const c = cfg();
        R.mode = 'count'; R.target = c.target; R.start = Date.now() / 1000 + c.wait;
        const N = native();
        // Başlangıç anı şimdiden verilir: geri sayımda ekran kapansa bile süre doğru anda başlar
        if (N) N.sprintStart({ target: c.target, factor: c.factor, start: R.start * 1000 }).catch(e => { console.warn('Ölçüm başlatılamadı:', e); O2.toast('Ölçüm başlatılamadı', 'bolt'); });
        else R.meter = new Meter(c.target, c.factor, R.start);
        draw();
        const my = R, step = () => {
            if (R !== my || R.mode !== 'count') return;
            const left = Math.ceil(R.start - Date.now() / 1000);
            if (left <= 0) { R.mode = 'run'; R.shown = -1; if (!N) beep(1320, .5); O2.haptic([60, 40, 60]); draw(); return; }
            const e = $('o2-sp-c'); if (e && e.textContent !== String(left)) { e.textContent = left; if (left <= 3) { if (!N) beep(740); O2.haptic(30); } }
            R.count = setTimeout(step, 60);
        };
        step();
    };
    O2.sprintCancel = () => { if (R.mode === 'run' && !confirm('Bu koşu bırakılsın mı?')) return; clearTimeout(R.count); disarm(); R = { mode: 'ready', acc: null }; arm(); draw(); };

    function done(sec) {
        if (!R || R.mode === 'end') return;
        R.mode = 'end';
        disarm();
        const end = new Date((R.start + sec) * 1000), km = R.target / 1000, p = LS.get('olympus_profile', {}) || {}, kg = parseFloat(p.w) || 75;
        const res = R.res = {
            id: 'o2s_' + Date.now(), type: 'cardio', kind: 'run', title: `${name(R.target)} koşu`, sprint: R.target, timeSec: Math.round(sec * 10) / 10, laps: (R.splits || []).map(x => Math.round(x * 10) / 10),
            dayKey: O2.dayKey(end), startedAt: R.start * 1000, endedAt: end.getTime(), durationSec: Math.round(sec), distanceKm: km, paceSec: Math.round(sec / km),
            splits: [], route: [], kcal: Math.round(km * kg), volume: 0, setCount: 0, muscles: km >= 1 ? ['quads', 'hamstrings', 'calves'] : [], prs: [], exercises: []
        };
        O2.saveSessions([...O2.sessions(), res]);
        // Akademi'nin 400 m testine de yazılır (sınavda tam saniye esas alınır: yukarı yuvarla)
        if (R.target === 400 && O2.acad) O2.acad.update(st => { st.tests.push({ id: 'at_' + res.id, d: res.dayKey, track: st.track, res: { run400: Math.ceil(res.timeSec) } }); }, false);
        if (O2.cloudSave) O2.cloudSave();
        if (!native()) { beep(1320, .25); setTimeout(() => beep(1760, .6), 220); if (O2.voice) O2.voice(`Bitti. ${R.target} metre, ${clock(sec).replace(':', ' dakika ').replace(',', ' nokta ')} saniye`); }
        O2.haptic([200, 80, 200, 80, 300]);
        R.shift = 0;
        draw();
    }
    O2.sprintShift = (d) => { R.shift = Math.max(-40, Math.min(40, R.shift + d)); $('o2-sp-shift').textContent = !R.shift ? 'Tam çizgide' : `${Math.abs(R.shift)} m ${R.shift < 0 ? 'önündeydim' : 'geçmiştim'}`; O2.haptic(6); };
    O2.sprintDone = () => {
        // Çizginin önünde durduysa gerçek yol hedeften kısadır: çarpan küçülür
        if (R.shift) { const f = Math.max(.9, Math.min(1.1, cfg().factor * (R.target + R.shift) / R.target)); setCfg({ factor: Math.round(f * 10000) / 10000 }); O2.toast('Ayar kaydedildi, sonraki koşuda kullanılacak', 'check'); }
        O2.sprintClose();
    };
    O2.sprintDelete = () => {
        if (!confirm('Bu derece silinsin mi?')) return;
        const id = R.res.id;
        O2.saveSessions(O2.sessions().filter(s => s.id !== id));
        if (O2.acad) O2.acad.update(st => { st.tests = st.tests.filter(t => t.id !== 'at_' + id); }, false);
        O2.sprintClose();
    };
})();
