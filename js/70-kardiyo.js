// Olympus — kardiyo: başlangıç ekranı, canlı kayıt, hayaletle yarış, yarım kalan kaydı geri getirme.
// Hesap js/68'de, harita js/69'da, bitmiş aktivitenin ekranı js/71'de. iPhone'da kaydı TrackRecorder.swift tutar; burası satırları okuyup gösterir.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS, I = (n, c) => O2.icon(n, c), esc = (v) => escapeHTML(v), $ = (id) => document.getElementById(id);
    const KINDS = {
        run: { label: 'Koşu', symbol: 'figure.run', max: 12, kcal: 1, muscles: ['quads', 'hamstrings', 'calves'] },
        walk: { label: 'Yürüyüş', symbol: 'figure.walk', max: 5, kcal: .5, muscles: [] },
        ride: { label: 'Bisiklet', symbol: 'bicycle', max: 28, kcal: .3, muscles: ['quads'] }
    };
    O2.RUN_KINDS = KINDS;
    const native = () => O2.isIOSApp && O2.isIOSApp() && window.Capacitor.Plugins.OlympusNative;
    const quiet = (p) => Promise.resolve(p).catch(e => { console.warn('Kardiyo:', e && e.message || e); return null; });
    const pref = () => ({ kind: 'run', type: 'free', km: 5, min: 30, work: 60, rest: 60, reps: 8, ghost: '', voice: true, pulse: false, cam: '3b', ...(LS.get('oly2_cardio', {}) || {}) });
    const setPref = (p) => LS.set('oly2_cardio', { ...pref(), ...p });
    const clockText = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`; };
    // Koşuda dakika/km, bisiklette km/s
    const rate = (v, kind) => !(v > .4) ? '–' : kind === 'ride' ? O2.fmtNum(v * 3.6, 1) : (1000 / v > 3599 ? '–' : clockText(Math.round(1000 / v)));
    const unit = (kind) => kind === 'ride' ? 'km/s' : '/km';
    O2.runRate = rate; O2.runUnit = unit; O2.runClock = clockText;
    const weight = () => parseFloat((LS.get('olympus_profile', {}) || {}).w) || 75;
    const kcal = (kind, m, climb) => Math.round(m / 1000 * weight() * KINDS[kind].kcal + climb * weight() * .0094);

    // ---------- Katman ----------
    let layer = null, map = null, home = null;
    const box = () => layer || (layer = $('oly2-screen').appendChild(Object.assign(document.createElement('div'), { id: 'o2-run', className: 'rn hidden' })));
    const visible = () => !!layer && !layer.classList.contains('hidden');
    const show = () => { box().classList.remove('hidden'); if (O2.markLayer) O2.markLayer(); pill(); };
    const hide = () => { if (map) { map.destroy(); map = null; } box().classList.add('hidden'); box().innerHTML = ''; if (home) home = null; pill(); };
    const baseOpen = O2.isCardioOpen;
    O2.isCardioOpen = () => visible() || baseOpen();
    const baseBack = O2.back;
    O2.back = () => {
        if (O2.isSheetOpen()) return baseBack();
        if (visible()) { if (R) O2.runMinimize(); else O2.runHomeClose(); return; }
        baseBack();
    };

    // ==========================================
    // 🛫 BAŞLANGIÇ EKRANI
    // ==========================================
    const GOALS = [['free', 'Serbest'], ['distance', 'Mesafe'], ['time', 'Süre'], ['interval', 'Aralık'], ['ghost', 'Hayalet']];
    O2.cardioSheet = () => {
        if (R) return O2.runOpen();
        O2.closeSheet(true);
        const p = pref(), first = !visible();
        home = { fix: null, landed: false, pulse: null };
        show();
        layer.innerHTML = `
            <div class="rn-map" id="rn-map"></div><div class="rn-veil"></div>
            <header class="rn-top"><button class="rn-round" onclick="O2.runHomeClose()" aria-label="Kapat">${I('close')}</button><div class="rn-sig" id="rn-sig" role="status"></div><button class="rn-round" onclick="O2.runSheet()" aria-label="Koşularım">${I('progress')}</button></header>
            <div class="rn-scroll" id="rn-scroll"><div class="rn-gap"></div>
                <section class="rn-card"><div id="rn-form"></div></section>
                <section class="rn-else">
                    ${O2.sprintOpen ? `<button class="rn-line" onclick="O2.runHomeClose();O2.sprintOpen()"><b>400 metre</b><small>Mesafe dolunca süre kendisi durur</small>${I('chev')}</button>` : ''}
                    <button class="rn-line" onclick="O2.runSheet()"><b>Koşularım</b><small>Haftalar, en iyi dereceler, bütün geçmiş</small>${I('chev')}</button>
                    ${O2.stravaSheet ? `<button class="rn-line" onclick="O2.stravaSheet()"><b>Strava geçmişini al</b><small>Eski koşuların burada yarışılacak hayalet olsun</small>${I('chev')}</button>` : ''}
                    ${O2.weatherCard ? O2.weatherCard() : ''}
                    ${recent()}
                    ${O2.indoorListHTML ? O2.indoorListHTML() : ''}
                </section>
            </div>
            <div class="rn-go"><button onclick="O2.runGo()" id="rn-go"><span>Başlat</span></button></div>`;
        form();
        openMap(first);
        warm();
        if (p.pulse && native()) quiet(native().trackArm({ pulse: true }));
    };
    function recent() {
        const l = O2.sessions().filter(s => s.type === 'cardio').slice(-3).reverse();
        return !l.length ? '' : `<div class="o2-section-head"><h3>Son kardiyolar</h3></div>${l.map(s => `<button class="rn-line" onclick="${s.route && s.route.length > 1 ? `O2.activityOpen('${esc(s.id)}')` : `O2.sessionSheet('${esc(s.id)}')`}">${O2.routeSVG && s.route && s.route.length > 1 ? O2.routeSVG(s.route, 44) : ''}<b>${esc(s.title)}</b><small>${O2.prettyDate(s.dayKey)} · ${clockText(s.durationSec)}</small><em>${s.distanceKm ? `${O2.fmtNum(s.distanceKm, 2)} km` : `${O2.fmtNum(s.kcal)} kcal`}</em></button>`).join('')}`;
    }
    const step = (key, label, val, d, lo, hi) => `<div class="rn-step"><small>${label}</small><button onclick="O2.runSet('${key}',-${d},${lo},${hi})" aria-label="${label} azalt">−</button><b>${val}</b><button onclick="O2.runSet('${key}',${d},${lo},${hi})" aria-label="${label} artır">+</button></div>`;
    const picks = (key, list, cur, f) => `<div class="rn-picks">${list.map(v => `<button class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}" onclick="O2.runPick('${key}',${v})">${f(v)}</button>`).join('')}</div>`;
    function form() {
        const el = $('rn-form'), p = pref();
        if (!el) return;
        const g = ghosts(p.kind), ghost = g.find(x => x.id === p.ghost) || g[0];
        const body = {
            free: () => `<p>Hedef yok. Ne kadar istersen o kadar.</p>`,
            distance: () => `${step('km', 'Kilometre', O2.fmtNum(p.km, 1), .5, .5, 200)}${picks('km', [1, 3, 5, 10], p.km, v => `${v} km`)}`,
            time: () => `${step('min', 'Dakika', p.min, 5, 5, 600)}${picks('min', [15, 30, 45, 60], p.min, v => `${v} dk`)}`,
            interval: () => `${step('work', 'Hızlı', `${p.work} sn`, 10, 10, 1200)}${step('rest', 'Yavaş', `${p.rest} sn`, 10, 0, 1200)}${step('reps', 'Tekrar', p.reps, 1, 1, 60)}<p>Toplam ${clockText((p.work + p.rest) * p.reps)}. Geçişleri sesli söylerim.</p>`,
            ghost: () => !g.length ? `<p>Yarışacak bir kayıt yok. En az 1 kilometrelik ilk ${KINDS[p.kind].label.toLocaleLowerCase('tr')} kaydından sonra hayaletin burada belirir.</p>` : `<p>Eski kendinle yarış: kaç saniye önde ya da geride olduğunu canlı gör.</p><div class="rn-ghosts">${g.map(x => `<button class="${x.id === ghost.id ? 'on' : ''}" aria-pressed="${x.id === ghost.id}" onclick="O2.runPick('ghost','${esc(x.id)}')"><b>${x.name}</b><span>${O2.fmtNum(x.km, 2)} km</span><span>${rate(x.v, p.kind)}${unit(p.kind)}</span></button>`).join('')}</div>`
        };
        el.innerHTML = `
            <div class="rn-kinds" role="tablist">${Object.entries(KINDS).map(([k, v]) => `<button role="tab" aria-selected="${k === p.kind}" class="${k === p.kind ? 'on' : ''}" onclick="O2.runPick('kind','${k}')">${v.label}</button>`).join('')}</div>
            <div class="rn-goals">${GOALS.map(([k, l]) => `<button class="${k === p.type ? 'on' : ''}" aria-pressed="${k === p.type}" onclick="O2.runPick('type','${k}')">${l}</button>`).join('')}</div>
            <div class="rn-goal-body">${body[p.type]()}</div>
            <button class="rn-tog" role="switch" aria-checked="${p.voice}" onclick="O2.runFlip('voice')"><span><b>Sesli koç</b><small>Kilometre, hedef ve hayalet farkını söyler</small></span><i class="o2-switch ${p.voice ? 'on' : ''}"></i></button>
            ${native() ? `<button class="rn-tog" role="switch" aria-checked="${p.pulse}" onclick="O2.runFlip('pulse')"><span><b>Canlı nabız</b><small id="rn-pulse">${pulseText()}</small></span><i class="o2-switch ${p.pulse ? 'on' : ''}"></i></button>` : ''}`;
    }
    function pulseText() {
        const s = home && home.pulse;
        if (!pref().pulse) return 'Nabız yayını açık saatten ya da göğüs bandından';
        return { on: `${s && s.name}: ${s && Math.round(s.v)} atım`, connecting: `${s && s.name} bağlanıyor`, bluetooth: 'Bluetooth kapalı', denied: 'Bluetooth izni kapalı: Ayarlar → Olympus Training' }[s && s.state] || 'Aranıyor. Saatinde Ayarlar → Nabız yayını (HR Data Broadcasts) açık olmalı';
    }
    O2.runPick = (k, v) => { setPref({ [k]: v }); O2.haptic(8); form(); };
    O2.runSet = (k, d, lo, hi) => { setPref({ [k]: O2.clamp(+(pref()[k] + d).toFixed(1), lo, hi) }); O2.haptic(6); form(); };
    O2.runFlip = (k) => { const on = !pref()[k]; setPref({ [k]: on }); O2.haptic(10); if (k === 'pulse' && native()) quiet(native().trackArm({ pulse: on })); form(); };
    O2.runHomeClose = () => { cool(); hide(); O2.render(); };

    async function openMap(globe) {
        const el = $('rn-map'), h = home;
        const m = await O2.map3d(el, { globe, touch: true, center: h.fix });
        if (!m || home !== h) { if (m && !R) m.destroy(); return; }
        map = m;
        map.setPad(Math.round(innerHeight * .42));
        if (h.fix) land();
    }
    function land() { if (!map || !home || home.landed || !home.fix) return; home.landed = true; map.setMe(home.fix); map.land(home.fix); }
    function signal(acc, denied, coarse) {
        const el = $('rn-sig');
        if (!el) return;
        const lv = acc === null ? 0 : acc <= 8 ? 4 : acc <= 15 ? 3 : acc <= 30 ? 2 : 1;
        el.innerHTML = `<i class="rn-bars" data-n="${lv}"><u></u><u></u><u></u><u></u></i>${denied ? 'Konum izni kapalı' : coarse ? 'Tam konum kapalı' : acc === null ? 'GPS aranıyor' : lv >= 3 ? 'GPS hazır' : `GPS zayıf, ±${Math.round(acc)} m`}`;
        el.classList.toggle('bad', !!(denied || coarse));
    }
    // Başlamadan önce GPS ısınsın
    let warmId = null, warmTimer = null;
    function warm() {
        cool(true);
        signal(null);
        const N = native(), got = (lat, lon, acc) => { if (!home) return; home.fix = [lat, lon]; signal(acc); if (map && home.landed) map.setMe(home.fix); land(); };
        if (N) {
            quiet(N.trackArm({ on: true }));
            warmTimer = setInterval(async () => {
                const s = await quiet(N.trackState({ from: 1e9 }));
                if (!s || !home) return;
                if (s.fix && Date.now() - s.fix[3] < 20000) got(s.fix[0], s.fix[1], s.fix[2]);
                if (s.denied || s.coarse) signal(null, s.denied, s.coarse);
                home.pulse = { state: s.pulseState, v: s.pulse, name: s.pulseName };
                const el = $('rn-pulse'); if (el) el.textContent = pulseText();
            }, 1000);
        } else if (navigator.geolocation) warmId = navigator.geolocation.watchPosition(p => got(p.coords.latitude, p.coords.longitude, p.coords.accuracy), e => signal(null, e.code === 1), { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
        else signal(null, true);
    }
    function cool(keep) {
        clearInterval(warmTimer);
        if (warmId !== null) navigator.geolocation.clearWatch(warmId);
        warmId = null;
        if (!keep && native() && !R) quiet(native().trackArm({ on: false }));
    }

    // ==========================================
    // 👻 HAYALET: eski koşunun her 100 metredeki süresi
    // ==========================================
    function ghosts(kind) {
        const l = O2.sessions().filter(s => s.type === 'cardio' && !s.sprint && (KINDS[s.kind] ? s.kind : 'run') === kind && s.distanceKm >= 1 && s.durationSec > 60 && s.distanceKm * 1000 / s.durationSec <= KINDS[kind].max);
        if (!l.length) return [];
        const v = (s) => s.distanceKm * 1000 / (s.movingSec || s.durationSec), out = [], add = (s, name) => { if (s && !out.some(x => x.id === s.id)) out.push({ id: s.id, name, km: s.distanceKm, v: v(s) }); };
        add(l[l.length - 1], 'Son');
        add(l.reduce((a, b) => v(b) > v(a) ? b : a), 'En hızlı');
        add(l.reduce((a, b) => b.distanceKm > a.distanceKm ? b : a), 'En uzun');
        l.slice(-6, -1).reverse().forEach(s => add(s, O2.prettyDate(s.dayKey)));
        return out.slice(0, 5);
    }
    function ghostTimes(id) {
        const s = O2.sessions().find(x => x.id === id);
        if (!s) return [];
        const m = s.distanceKm * 1000, d = O2.trackDetail ? O2.trackDetail(id) : null, pts = [[0, 0]];
        if (d) d.forEach(p => { if (p.m > pts[pts.length - 1][0]) pts.push([p.m, p.t]); });
        else { let t = 0; (s.splits || []).forEach((x, i) => { t += x; pts.push([(i + 1) * 1000, t]); }); }
        const end = pts[pts.length - 1];
        if (m > end[0] + 5) pts.push([m, Math.max(s.durationSec, end[1] + 1)]);
        const out = [];
        for (let i = 1, x = 100; x <= m && out.length < 600; x += 100) { while (i < pts.length - 1 && pts[i][0] < x) i++; const [a, b] = [pts[i - 1], pts[i]]; out.push(+(a[1] + (b[1] - a[1]) * Math.min(1, (x - a[0]) / Math.max(1, b[0] - a[0]))).toFixed(1)); }
        return out;
    }

    // ==========================================
    // 💾 WEB'DE KAYIT: satırlar IndexedDB'ye eklenir, sekme kapansa da kalır
    // ==========================================
    const LIVE = 'kardiyo_canli';
    const idb = () => new Promise((ok, no) => { const r = indexedDB.open('olympus-kardiyo', 1); r.onupgradeneeded = () => r.result.createObjectStore('satir', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    let base = null;
    const store = async (mode, fn) => { base = base || idb(); const t = (await base).transaction('satir', mode), q = fn(t.objectStore('satir')); return new Promise((ok, no) => { t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); };
    const keep = (row) => { if (!native()) quiet(store('readwrite', s => s.add(row))); };
    const wipe = () => { localStorage.removeItem(LIVE); return quiet(store('readwrite', s => s.clear())); };

    // ==========================================
    // 🔴 CANLI KAYIT
    // ==========================================
    let R = null, watch = null, beat = null, lock = null, pulling = false;
    const goalOf = (p) => p.type === 'distance' ? { type: 'distance', value: p.km * 1000 } : p.type === 'time' ? { type: 'time', value: p.min * 60 } : p.type === 'interval' ? { type: 'interval', work: p.work, rest: p.rest, reps: p.reps } : null;
    const pack = (g) => !g ? [0, 0, 0, 0] : g.type === 'distance' ? [1, g.value, 0, 0] : g.type === 'time' ? [2, g.value, 0, 0] : [3, g.work, g.rest, g.reps];
    const unpack = (a) => !a || !a[0] ? null : a[0] === 1 ? { type: 'distance', value: a[1] } : a[0] === 2 ? { type: 'time', value: a[1] } : { type: 'interval', work: a[1], rest: a[2], reps: a[3] };
    function make({ id, kind, start, goal, ghost, voice, restored }) {
        return { id, kind, start, goal, ghost: ghost || [], voice, restored, n: 0, meter: new O2.TrackMeter(start / 1000, KINDS[kind].max), coach: new O2.TrackCoach(goal, ghost), path: [], series: [], pulses: [], cads: [], alt0: [], pulse: -1, cad: -1, acc: null, head: null, cam: pref().cam, free: 0, data: false, denied: false };
    }
    O2.runActive = () => !!R;

    function take(row, live) {
        const m = R.meter, was = m.paused;
        R.n++;
        m.add(row);
        if (row[1] === 0) {
            R.acc = row[4];
            if (row[10] > 0) { R.pulse = row[10]; R.pulses.push(row[10]); } else R.pulse = -1;
            if (row[11] > 0) { R.cad = row[11]; R.cads.push(row[11]); }
            if (row[9] > -9000 && row[6] >= 0 && row[6] < 20 && R.alt0.length < 30) R.alt0.push(row[5] - row[9]);
            if (m.hasFix && !m.paused) {
                const l = R.path[R.path.length - 1], d = l ? Math.hypot((m.lat - l[0]) * 111195, (m.lon - l[1]) * 111195 * Math.cos(m.lat * Math.PI / 180)) : 99;
                if (d >= 3) {
                    if (l && d < 200) { const b = O2.bearing(l, [m.lat, m.lon]); R.head = R.head === null ? b : R.head + ((((b - R.head) % 360) + 540) % 360 - 180) * .35; }
                    R.path.push([m.lat, m.lon, m.speed]);
                }
            }
        } else if (row[1] === 3) { if (row[4] > 0) R.pulse = row[4]; if (row[5] > 0) R.cad = row[5]; }
        const t = m.clock(row[0]), s = R.series[R.series.length - 1];
        if ((!s || t - s.t >= 3) && !m.paused) R.series.push({ t, m: m.meters, v: m.speed, h: row[1] === 0 ? (row[9] > -9000 ? row[9] : row[6] >= 0 && row[6] < 20 ? row[5] : null) : null, hr: R.pulse, cad: R.cad, lat: m.lat, lon: m.lon });
        if (was !== m.paused && live) paintState();
        const said = R.coach.cues(m.meters, t, m.splits);
        // iPhone'da motor konuşur; web'de tarayıcı
        if (live && said.length) { O2.haptic([40, 60, 40]); flash(said[0].split('. ').slice(0, 2).join('. ')); if (R.voice && !native()) speak(said.join('. ')); }
    }
    const speak = (t) => { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'tr-TR'; speechSynthesis.speak(u); } catch (e) { } };
    const nowRow = (type) => [Math.max(Date.now() / 1000, R ? R.meter.lastTime : 0), type];

    O2.runGo = async () => {
        if (R) return O2.runOpen();
        const p = pref(), g = ghosts(p.kind), chosen = p.type === 'ghost' ? (g.find(x => x.id === p.ghost) || g[0]) : null;
        if (!native() && !navigator.geolocation) { O2.toast('Bu cihaz konum servisini desteklemiyor', 'run'); return; }
        const ghost = chosen ? ghostTimes(chosen.id) : [];
        cool(true);
        const from = home && home.fix;
        home = null;
        // Süre sayımdan sonra başlar; GPS sayım sırasında da ısınır
        R = make({ id: 'o2c_' + Date.now(), kind: p.kind, start: Date.now() + 3000, goal: ghost.length ? { type: 'distance', value: chosen.km * 1000 } : goalOf(p), ghost, voice: p.voice });
        const N = native();
        if (N) await quiet(N.startTrack({ id: R.id, kind: R.kind, title: KINDS[R.kind].label, symbol: KINDS[R.kind].symbol, speed: R.kind === 'ride', voice: R.voice, max: KINDS[R.kind].max, start: R.start, goal: pack(R.goal), ghost }));
        else { await wipe(); localStorage.setItem(LIVE, JSON.stringify({ id: R.id, kind: R.kind, start: R.start, goal: pack(R.goal), ghost, voice: R.voice })); listen(); }
        screen(from);
        count();
        if (N && p.pulse) quiet(N.trackArm({ pulse: true }));
    };
    function count() {
        const el = document.createElement('div');
        el.className = 'rn-count'; el.setAttribute('role', 'status');
        layer.appendChild(el);
        const draw = () => { if (!R || !el.isConnected) return; const left = Math.ceil((R.start - Date.now()) / 1000); if (left <= 0) { O2.haptic([60, 40, 120]); el.remove(); return; } if (el.textContent !== String(left)) { el.innerHTML = `<b>${left}</b>`; O2.haptic(30); } setTimeout(draw, 100); };
        draw();
    }

    // Web: konum izleme
    function listen() {
        if (watch !== null) navigator.geolocation.clearWatch(watch);
        watch = navigator.geolocation.watchPosition(p => {
            if (!R) return;
            const c = p.coords, v = c.speed, known = v !== null && v >= 0 && c.accuracy <= 25, n = (x) => x === null || x === undefined || !isFinite(x) ? -1 : x;
            R.denied = false;
            const row = [p.timestamp / 1000, 0, c.latitude, c.longitude, c.accuracy, n(c.altitude), n(c.altitudeAccuracy), known ? v : -1, known ? 1 : -1, -9999, -1, -1];
            if (row[0] < R.start / 1000 - 1) { R.acc = c.accuracy; if (map) map.setMe([c.latitude, c.longitude]); return; }
            keep(row); take(row, true); paint();
        }, e => { if (R) { R.denied = e.code === 1; paint(); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    }
    // iPhone: motorun yazdığı yeni satırlar
    async function pull() {
        const N = native();
        if (!N || !R || pulling) return;
        pulling = true;
        const id = R.id, s = await quiet(N.trackState({ from: R.n }));
        pulling = false;
        if (!s || !R || R.id !== id) return;
        if (!s.active || s.id !== id) return;
        R.denied = s.denied; R.coarse = s.coarse;
        if (s.fix && R.acc === null) { R.acc = s.fix[2]; if (map) map.setMe([s.fix[0], s.fix[1]]); }
        // Uygulama uzun süre arkada kaldıysa binlerce satır gelir: yalnız son satırlar canlı sayılır
        (s.rows || []).forEach((r, i, l) => take(r, l.length - i < 4));
        paint();
    }

    function run() {
        clearInterval(beat);
        beat = setInterval(() => { if (document.hidden || !R) return; if (native()) pull(); else { const c = R.coach.cues(R.meter.meters, R.meter.clock(Date.now() / 1000), R.meter.splits); if (c.length) { flash(c[0]); if (R.voice) speak(c.join('. ')); } } paint(); pill(); }, 1000);
        wake();
    }
    async function wake() { try { if ('wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { } }

    // ---------- Canlı ekran ----------
    function screen(from) {
        const reuse = map && $('rn-map');
        if (!reuse && map) { map.destroy(); map = null; }
        const held = reuse ? $('rn-map') : null;
        show();
        box().innerHTML = `
            <div class="rn-veil live"></div>
            <header class="rn-top"><button class="rn-round" onclick="O2.runMinimize()" aria-label="Küçült, kayıt sürsün">${I('chev', 'down')}</button><div class="rn-sig" id="rn-sig" role="status"></div><button class="rn-round" onclick="O2.runCam()" aria-label="Harita açısını değiştir" id="rn-cam">3B</button></header>
            <button class="rn-back" id="rn-back" onclick="O2.runCenter()" hidden>Konumuma dön</button>
            <div class="rn-flash" id="rn-flash" role="status"></div>
            <section class="rn-hud" id="rn-hud"></section>`;
        if (held) box().prepend(held); else { const el = Object.assign(document.createElement('div'), { id: 'rn-map', className: 'rn-map' }); box().prepend(el); }
        hud();
        run();
        if (held) { map.setPad(hudHeight()); if (from) map.follow(from, { mode: R.cam, ms: 1400 }); }
        else attach();
        paint();
    }
    async function attach() {
        const id = R.id, l = R.path[R.path.length - 1], m = await O2.map3d($('rn-map'), { center: l || null, onMove: () => { if (R) { R.free = Date.now(); const b = $('rn-back'); if (b) b.hidden = false; } } });
        if (!m) return;
        if (!R || R.id !== id || !visible() || map) { m.destroy(); return; }
        map = m;
        map.setPad(hudHeight());
        R.drawn = -1;
        paint();
    }
    const hudHeight = () => { const h = $('rn-hud'); return h ? h.offsetHeight : 380; };

    function hud() {
        const el = $('rn-hud');
        if (!el || !R) return;
        const p = R.meter.paused;
        el.classList.toggle('open', R.data);
        el.innerHTML = `
            <div class="rn-race" id="rn-race" ${R.goal || R.ghost.length ? '' : 'hidden'}></div>
            <div class="rn-main"><div class="rn-dist"><strong id="rn-dist">0,00</strong><span>km</span></div><div class="rn-time"><strong id="rn-time">0:00</strong><span id="rn-sub"></span></div></div>
            <canvas class="rn-tape" id="rn-tape" aria-hidden="true"></canvas>
            <div class="rn-met" id="rn-met"></div>
            ${R.data ? '<div class="rn-deep" id="rn-deep"></div>' : ''}
            <footer class="${p ? 'stop' : ''}">${p ? `
                <button class="rn-end" id="rn-end"><i></i><span>Bitirmek için basılı tut</span></button><button class="rn-play" onclick="O2.runPause(false)">Devam et</button>` : `
                <button class="rn-side" onclick="O2.runVoice()" aria-pressed="${R.voice}" aria-label="Sesli koç">${I('sound', R.voice ? '' : 'off')}<span>${R.voice ? 'Ses açık' : 'Ses kapalı'}</span></button>
                <button class="rn-pause" onclick="O2.runPause(true)" aria-label="Duraklat"><i></i><i></i></button>
                <button class="rn-side" onclick="O2.runData()" aria-pressed="${R.data}">${I(R.data ? 'run' : 'progress')}<span>${R.data ? 'Harita' : 'Veriler'}</span></button>`}
            </footer>`;
        if (p) hold($('rn-end'));
    }
    function hold(b) {
        let t = null;
        const stop = () => { clearTimeout(t); t = null; b.classList.remove('on'); };
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); O2.haptic(20); t = setTimeout(() => { stop(); O2.runFinish(); }, 1000); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, stop));
        b.addEventListener('contextmenu', (e) => e.preventDefault());
        b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); O2.runFinish(); } });
    }
    function paintState() { hud(); if (map) map.setPad(hudHeight()); paint(); pill(); }

    const zone = (hr) => { const age = parseInt((LS.get('olympus_profile', {}) || {}).a) || 25, x = hr / (220 - age); return x < .6 ? ['Isınma', 0] : x < .7 ? ['Yağ yakımı', .25] : x < .8 ? ['Dayanıklılık', .5] : x < .9 ? ['Eşik', .75] : ['Azami', 1]; };
    O2.pulseZone = zone;
    function paint() {
        if (!R || !visible() || !$('rn-dist')) return;
        const m = R.meter, t = m.clock(Date.now() / 1000), avg = m.moving > 5 ? m.meters / m.moving : 0, k = R.kind;
        $('rn-dist').textContent = O2.fmtNum(m.meters / 1000, 2).replace(/^(\d+)$/, '$1,00').replace(/,(\d)$/, ',$10');
        $('rn-time').textContent = clockText(t);
        signal(R.acc, R.denied, R.coarse);
        const far = Date.now() / 1000 - m.lastTime;
        $('rn-sub').textContent = m.paused ? 'duraklatıldı' : R.coach.goal && R.coach.goal.type === 'interval' ? ((s) => s.over ? 'soğuma' : `${s.hard ? 'hızlan' : 'yavaşla'} ${s.left} sn`)(R.coach.stage(t)) : m.byStep ? 'adımdan ölçülüyor' : t > 15 && far > 12 && !native() ? 'sinyal yok' : 'süre';
        const cell = (v, u, l) => `<div><b>${v}<small>${u}</small></b><span>${l}</span></div>`;
        $('rn-met').innerHTML = cell(m.paused ? '–' : rate(m.speed, k), unit(k), 'şimdi') + cell(rate(avg, k), unit(k), 'ortalama') + (R.pulse > 0 ? cell(Math.round(R.pulse), '', `nabız, ${zone(R.pulse)[0].toLocaleLowerCase('tr')}`) : R.cad > 0 && k !== 'ride' ? cell(Math.round(R.cad), '', 'adım/dk') : cell(O2.fmtNum(kcal(k, m.meters, m.climb)), '', 'kalori'));
        race(m, t);
        tape(avg);
        if (R.data) deep(m, avg);
        if (map && !R.data) {
            const last = m.hasFix ? [m.lat, m.lon] : null;
            if (last) {
                map.setMe(last, R.head);
                if (R.drawn !== R.path.length) { R.drawn = R.path.length; map.setTrail([...R.path.filter((_, i, l) => l.length < 900 || i % Math.ceil(l.length / 900) === 0), [...last, m.speed]], avg); }
                if (R.free && Date.now() - R.free > 15000) O2.runCenter();
                else if (!R.free) { if (R.cam === 'tum' && R.path.length > 1) map.fit(R.path, { pitch: 30 }); else map.follow(last, { heading: m.speed > .6 ? R.head : null, mode: R.cam }); }
            }
        }
    }
    // Hedef çizgisi: sen ve hayaletin aynı pistte
    function race(m, t) {
        const el = $('rn-race'), c = R.coach;
        if (!el || el.hidden) return;
        const p = Math.max(0, c.progress(m.meters, t)), lead = c.lead(m.meters, t);
        let ghost = null;
        if (R.ghost.length) { let i = R.ghost.findIndex(x => x > t); if (i < 0) i = R.ghost.length; const a = i ? R.ghost[i - 1] : 0, b = R.ghost[i]; ghost = Math.min(1, (i + (b ? (t - a) / (b - a) : 0)) * 100 / (R.goal && R.goal.value || R.ghost.length * 100)); }
        const g = c.goal, left = !g ? '' : g.type === 'distance' ? `${O2.fmtNum(Math.max(0, g.value - m.meters) / 1000, 2)} km kaldı` : g.type === 'time' ? `${clockText(Math.max(0, g.value - t))} kaldı` : `${Math.min(g.reps, c.stage(t).round + 1)}/${g.reps} tekrar`;
        el.innerHTML = `<div class="rn-race-t"><b>${p >= 1 ? 'Hedef tamam' : left}</b>${lead !== null ? `<em class="${lead >= 0 ? 'up' : 'down'}">${lead >= 0 ? 'Öndesin' : 'Geridesin'} ${Math.abs(lead) >= 60 ? clockText(Math.abs(lead)) : `${Math.round(Math.abs(lead))} sn`}</em>` : ''}</div><div class="rn-lane"><i style="width:${p * 100}%"></i>${ghost !== null ? `<u style="left:${ghost * 100}%"></u>` : ''}<s style="left:${p * 100}%"></s></div>`;
    }
    // Tempo şeridi: son dakikaların hızı, ısı renginde
    function tape(avg) {
        const c = $('rn-tape');
        if (!c) return;
        const w = c.clientWidth, h = c.clientHeight, d = Math.min(3, devicePixelRatio || 1);
        if (!w) return;
        if (c.width !== Math.round(w * d)) { c.width = w * d; c.height = h * d; }
        const g = c.getContext('2d'), gap = 7, n = Math.floor(w / gap), l = R.series.slice(-n), top = Math.max(avg * 1.6, 1);
        g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineWidth = 3.5;
        for (let i = 0; i < n; i++) {
            const s = l[l.length - 1 - i], x = w - 3 - i * gap, y = s ? Math.max(2, Math.min(1, s.v / top) * (h - 6)) : 1;
            g.strokeStyle = s ? O2.heat(O2.heatOf(s.v, avg), 1 - i / n * .75) : 'rgba(255,255,255,.1)';
            g.beginPath(); g.moveTo(x, h - 3); g.lineTo(x, h - 3 - y); g.stroke();
        }
    }
    function deep(m, avg) {
        const el = $('rn-deep'), k = R.kind, best = Math.max(0, ...R.series.map(s => s.v)), row = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
        if (!el) return;
        const laps = m.splits.map((s, i) => s - (i ? m.splits[i - 1] : 0)), quick = Math.min(...laps);
        el.innerHTML = `<div class="rn-rows">${row('Hareket süresi', clockText(m.moving))}${row('En hızlı', `${rate(best, k)} ${unit(k)}`)}${row('Kalori', `${O2.fmtNum(kcal(k, m.meters, m.climb))} kcal`)}${row('Tırmanış', `${Math.round(m.climb)} m`)}${row('İniş', `${Math.round(m.descent)} m`)}${k !== 'ride' && m.steps ? row('Adım', O2.fmtNum(m.steps)) : ''}${R.cad > 0 ? row('Kadans', `${Math.round(R.cad)} adım/dk`) : ''}${R.pulses.length ? row('Ortalama nabız', `${Math.round(R.pulses.reduce((a, b) => a + b, 0) / R.pulses.length)}`) : ''}</div>
            ${laps.length ? `<h4>Kilometreler</h4>${laps.map((s, i) => `<div class="rn-lap"><span>${i + 1}</span><i style="width:${quick / s * 100}%;background:${O2.heat(O2.heatOf(1000 / s, avg))}"></i><b>${clockText(s)}</b></div>`).reverse().join('')}` : '<p>İlk kilometren dolunca bölümler burada sıralanır.</p>'}`;
    }
    let flashT = null;
    function flash(t) { const el = $('rn-flash'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(flashT); flashT = setTimeout(() => el.classList.remove('on'), 5000); }

    O2.runCam = () => { if (!R) return; const list = [['3b', '3B'], ['ust', '2B'], ['tum', 'Tümü']], i = (list.findIndex(x => x[0] === R.cam) + 1) % 3; R.cam = list[i][0]; setPref({ cam: R.cam }); $('rn-cam').textContent = list[i][1]; O2.haptic(8); O2.runCenter(); };
    O2.runCenter = () => { if (!R) return; R.free = 0; const b = $('rn-back'); if (b) b.hidden = true; paint(); };
    O2.runVoice = () => { R.voice = !R.voice; setPref({ voice: R.voice }); if (native()) quiet(native().trackVoice({ on: R.voice })); O2.haptic(8); hud(); paint(); };
    O2.runData = () => { R.data = !R.data; O2.haptic(8); hud(); if (!R.data && map) { map.resize(); map.setPad(hudHeight()); R.drawn = -1; } paint(); };
    O2.runPause = async (on) => {
        if (!R || R.meter.paused === on) return;
        O2.haptic(on ? 30 : [20, 40, 60]);
        R.restored = false;
        if (native()) { await quiet(native().pauseTrack({ paused: on })); await pull(); if (R && R.meter.paused === on) paintState(); return; }
        const row = nowRow(on ? 1 : 2); keep(row); take(row, true);
    };
    O2.runMinimize = () => { if (map) { map.destroy(); map = null; } hide(); O2.render(); O2.toast('Kayıt sürüyor', 'run'); };
    O2.runOpen = () => { if (!R) return O2.cardioSheet(); if (visible() && $('rn-dist')) return; O2.closeSheet(true); if (map) { map.destroy(); map = null; } screen(); if (native()) pull(); };

    // ---------- Bitir ve sakla ----------
    O2.runFinish = async () => {
        if (!R) return;
        if (native()) await pull();
        const m = R.meter;
        if (m.meters < 50) {
            O2.sheet('Çok kısa bir kayıt', `<p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:var(--o2-text-2)">50 metreden kısa kayıtlar saklanmaz.</p><button class="o2-btn o2-btn-gold o2-btn-block" onclick="O2.closeSheet();O2.runPause(false)">Devam et</button><button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:8px" onclick="O2.closeSheet(true);O2.runDrop()">Kaydetmeden kapat</button>`);
            return;
        }
        const k = KINDS[R.kind], now = Date.now(), end = m.paused ? m.pausedAt * 1000 : now, km = m.meters / 1000, sec = Math.round(m.clock(end / 1000)), avg = (l) => l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0;
        const stepN = Math.max(1, Math.ceil(R.path.length / 250)), day = new Date(R.start);
        const laps = m.splits.map((s, i) => Math.round(s - (i ? m.splits[i - 1] : 0)));
        const rec = {
            id: R.id, type: 'cardio', kind: R.kind, title: k.label, dayKey: O2.dayKey(day), startedAt: R.start, endedAt: Math.round(end), durationSec: sec, movingSec: Math.round(m.moving), distanceKm: +km.toFixed(3), paceSec: km ? Math.round(m.moving / km) : null,
            splits: laps, route: R.path.filter((_, i) => i % stepN === 0 || i === R.path.length - 1).map(([a, b]) => [+a.toFixed(5), +b.toFixed(5)]), kcal: kcal(R.kind, m.meters, m.climb), climb: Math.round(m.climb), descent: Math.round(m.descent),
            volume: 0, setCount: 0, muscles: k.muscles, prs: [], exercises: []
        };
        if (R.pulses.length > 10) { rec.hr = avg(R.pulses); rec.hrMax = Math.round(Math.max(...R.pulses)); }
        if (R.cads.length > 10) rec.cad = avg(R.cads);
        if (m.steps) rec.steps = Math.round(m.steps);
        if (R.ghost.length) { const l = R.coach.lead(Math.min(m.meters, R.ghost.length * 100 - 1), m.clock(end / 1000)); if (l !== null && m.meters >= R.ghost.length * 100 - 100) rec.lead = Math.round(l); }
        const bests = O2.bestEfforts ? O2.bestEfforts(R.series) : {};
        if (Object.keys(bests).length) rec.efforts = bests;
        const alt = R.alt0.length ? R.alt0.slice().sort((a, b) => a - b)[Math.floor(R.alt0.length / 2)] : 0;
        if (O2.saveTrackDetail) O2.saveTrackDetail(R.id, R.series.map(s => ({ ...s, h: s.h === null ? null : s.h + alt })));
        O2.saveSessions([...O2.sessions().filter(s => s.id !== rec.id), rec]);
        const past = LS.get('olympus_past_workouts', []) || [];
        past.push({ id: rec.id, date: O2.trDate(day), time: day.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), title: k.label, duration: `${O2.fmtNum(km, 2)} km | ${O2.fmtClock(sec)}` });
        LS.set('olympus_past_workouts', past);
        O2.cloudSave();
        if (typeof window.addOlympusPoints === 'function') window.addOlympusPoints(Math.round(50 + km * 20), 'Kardiyo');
        end_();
        O2.render();
        if (rec.route.length > 1) O2.activityOpen(rec.id, true); else O2.sessionSheet(rec.id);
    };
    O2.runDrop = () => { end_(); O2.render(); O2.toast('Kayıt silindi', 'run'); };
    function end_() {
        clearInterval(beat);
        if (watch !== null) navigator.geolocation.clearWatch(watch);
        watch = null;
        if (lock) { lock.release().catch(() => { }); lock = null; }
        const N = native();
        R = null;
        if (N) { quiet(N.trackArm({ pulse: false })); quiet(N.trackClear()); } else wipe();
        hide();
    }

    // ==========================================
    // 🛟 YARIM KALAN KAYIT
    // ==========================================
    let looking = false;
    O2.runRestore = async () => {
        if (R || looking) return;
        looking = true;
        try {
            const N = native();
            if (N) {
                const s = await quiet(N.trackState({ from: 0 }));
                if (!s || !s.active || R) return;
                if (!KINDS[s.kind] || !/^o2c_/.test(s.id)) { if (s.restored) quiet(N.trackClear()); return; }
                R = make({ id: s.id, kind: s.kind, start: s.start, goal: unpack(s.goal), ghost: s.ghost, voice: s.voice, restored: s.restored });
                (s.rows || []).forEach(r => take(r, false));
            } else {
                const meta = JSON.parse(localStorage.getItem(LIVE) || 'null');
                if (!meta || !KINDS[meta.kind]) return;
                const rows = await quiet(store('readonly', x => x.getAll())) || [];
                R = make({ ...meta, goal: unpack(meta.goal), restored: true });
                rows.forEach(r => take(r, false));
                if (!R.meter.paused && Date.now() / 1000 - R.meter.lastTime > 120) { const row = [R.meter.lastTime + 1, 1]; keep(row); take(row, false); }
                listen();
            }
            run();
            pill();
            if (O2.ui && O2.ui.tab === 'today' && !O2.isSheetOpen()) O2.render();
            if (R.restored && !(O2.isPlayerOpen && O2.isPlayerOpen())) { O2.runOpen(); flash(R.meter.paused ? 'Yarım kalan kaydın kurtarıldı. Devam et ya da bitir' : 'Kaydın sürüyor'); }
        } finally { looking = false; }
    };
    const baseScreen = O2.open;
    O2.open = async (...a) => { const r = baseScreen(...a); setTimeout(O2.runRestore, 600); return r; };
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (R) { wake(); if (native()) pull(); else paint(); } else if (!$('oly2-screen').classList.contains('hidden')) O2.runRestore(); });

    // Ekran küçükken: alttaki kapsül ve Bugün kartı
    function pill() {
        let el = $('rn-pill');
        if (!R || visible()) { if (el) el.remove(); return; }
        if (!el) { el = Object.assign(document.createElement('button'), { id: 'rn-pill', className: 'rn-pill' }); el.onclick = O2.runOpen; $('oly2-screen').appendChild(el); }
        const m = R.meter;
        el.classList.toggle('stop', m.paused);
        el.innerHTML = `<i></i><b>${O2.fmtNum(m.meters / 1000, 2)} km</b><span>${clockText(m.clock(Date.now() / 1000))}</span><em>${m.paused ? 'Duraklatıldı' : KINDS[R.kind].label}</em>`;
    }
    O2.runLiveCard = () => !R ? '' : `<div class="o2-card o2-card-glow is-tap" onclick="O2.runOpen()" style="margin-bottom:12px"><div class="o2-coach"><div class="o2-coach-orb">${I('run')}</div><div style="flex:1"><h4>${KINDS[R.kind].label} ${R.meter.paused ? 'duraklatıldı' : 'sürüyor'}</h4><p>${O2.fmtNum(R.meter.meters / 1000, 2)} km · devam etmek için dokun</p></div>${I('chev', 'chev')}</div></div>`;

    // Eski çağrılar
    O2.cardioStart = (kind) => { if (KINDS[kind]) setPref({ kind }); O2.cardioSheet(); };
    O2.cardioFinish = () => { if (R) O2.runOpen(); };
    O2.runDebug = () => R;
})();
