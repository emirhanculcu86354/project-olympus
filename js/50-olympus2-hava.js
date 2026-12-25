// Olympus Training — hava durumuna göre koşu önerisi ve ev kardiyosu (aralıklı zamanlayıcı)
// Hava: Open-Meteo (anahtarsız). Kullanıcı "Aç" demeden konum istenmez; koordinat 2 haneye (~1 km) yuvarlanır.
// oly2_weather = { on, hidden, lat, lon, at, data } yalnızca bu cihazda kalır (js/37 SKIP).
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS;
    const I = (n, c) => O2.icon(n, c);
    const esc = (v) => escapeHTML(v);
    const $ = (id) => document.getElementById(id);

    // ==========================================
    // 🌦️ HAVA DURUMU
    // ==========================================
    const KEY = 'oly2_weather';
    const FRESH_MS = 45 * 60e3, STALE_MS = 3 * 36e5, RETRY_MS = 5 * 60e3;
    const store = () => LS.get(KEY, {}) || {};
    const patch = (p) => LS.set(KEY, { ...store(), ...p });
    let loading = false, lastError = '', lastTry = 0;

    const SKY = [
        [[0], '☀️', 'Açık'], [[1, 2], '🌤️', 'Parçalı bulutlu'], [[3], '☁️', 'Kapalı'], [[45, 48], '🌫️', 'Sisli'],
        [[56, 57, 66, 67], '🧊', 'Donan yağmur'], [[51, 53, 55, 61, 63, 65, 80, 81, 82], '🌧️', 'Yağmurlu'],
        [[71, 73, 75, 77, 85, 86], '🌨️', 'Karlı'], [[95, 96, 99], '⛈️', 'Fırtınalı']
    ];
    const sky = (code) => { const s = SKY.find(([codes]) => codes.includes(code)) || SKY[2]; return { icon: s[1], label: s[2] }; };

    // Bir saatlik havayı koşu açısından değerlendirir. wet: son saatlerde yağış oldu mu (zemin ıslak)
    // level: 0 uygun · 1 dikkatli · 2 evde kal
    O2.rateWeather = ({ temp, feels, code, gust, wet }) => {
        const kind = sky(code).label;
        if (kind === 'Fırtınalı') return { level: 2, why: 'Gök gürültülü fırtına var' };
        if (kind === 'Donan yağmur') return { level: 2, why: 'Donan yağmur var, zemin buz tutar' };
        if (temp <= 1 && (wet || kind === 'Karlı')) return { level: 2, why: 'Buzlanma riski var, zemin kaygan olabilir' };
        if (feels <= -10) return { level: 2, why: 'Hissedilen sıcaklık çok düşük' };
        if (feels >= 35) return { level: 2, why: 'Aşırı sıcak, sıcak çarpması riski var' };
        if (gust >= 60) return { level: 2, why: 'Çok kuvvetli rüzgâr var' };
        if (kind === 'Karlı') return { level: 1, why: 'Kar yağıyor, tempoyu düşür' };
        if (kind === 'Yağmurlu') return { level: 1, why: 'Yağmur var, zemin ıslak' };
        if (feels <= 0) return { level: 1, why: 'Soğuk, ısınmayı evde yap' };
        if (feels >= 29) return { level: 1, why: 'Sıcak, tempoyu düşür ve su al' };
        if (gust >= 40) return { level: 1, why: 'Rüzgârlı, ilk yarıyı rüzgâra karşı koş' };
        if (kind === 'Sisli') return { level: 1, why: 'Görüş düşük, parlak renk giy' };
        return { level: 0, why: 'Koşu için uygun' };
    };
    const outfit = (feels) => feels <= -5 ? 'Üç kat, eldiven, bere ve boyunluk'
        : feels <= 5 ? 'Uzun tayt, iki kat üst, eldiven'
        : feels <= 12 ? 'Uzun kollu ve hafif rüzgârlık'
        : feels <= 20 ? 'Tişört ve şort ya da ince tayt'
        : 'İnce, açık renk kıyafet, şapka ve su';

    // Open-Meteo yanıtından karta gereken özeti çıkarır (saat dilimi bulunulan yere göre)
    O2.parseWeather = (j) => {
        const c = j.current, h = j.hourly;
        const idx = Math.max(0, h.time.findIndex(t => t.slice(0, 13) === c.time.slice(0, 13)));
        const wetAt = (i) => h.precipitation.slice(Math.max(0, i - 6), i + 1).some(p => p > 0);
        const at = (i) => ({ hour: +h.time[i].slice(11, 13), temp: h.temperature_2m[i], feels: h.apparent_temperature[i], code: h.weather_code[i], gust: h.wind_gusts_10m[i], wet: wetAt(i) });
        const now = { temp: c.temperature_2m, feels: c.apparent_temperature, code: c.weather_code, gust: c.wind_gusts_10m, wet: wetAt(idx) };
        const next = [];
        for (let i = idx + 1; i < h.time.length && i <= idx + 12; i++) next.push(at(i));
        return { now, next };
    };

    // Şimdi uygun değilse önümüzdeki 12 saatte (06-22 arası) daha iyi ilk saat
    const betterHour = ({ now, next }) => {
        const level = O2.rateWeather(now).level;
        if (!level) return null;
        const day = next.filter(x => x.hour >= 6 && x.hour <= 21).map(x => ({ ...x, level: O2.rateWeather(x).level }));
        const best = Math.min(...day.map(x => x.level));
        return best < level ? day.find(x => x.level === best) : null;
    };

    const locate = () => new Promise((ok, no) => {
        if (!navigator.geolocation) return no(new Error('Bu cihaz konum servisini desteklemiyor.'));
        navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }),
            (e) => no(new Error(e.code === 1 ? 'Konum izni verilmedi. Cihaz ayarlarından açabilirsin.' : 'Konum alınamadı.')), { maximumAge: 36e5, timeout: 10000 });
    });

    async function refresh() {
        if (loading) return;
        loading = true; lastTry = Date.now(); lastError = '';
        try {
            const old = store();
            // Konum bu kez alınamazsa son bilinen yeri kullan
            const pos = await locate().catch(e => { if (old.lat === undefined) throw e; return { lat: old.lat, lon: old.lon }; });
            const vars = 'temperature_2m,apparent_temperature,precipitation,weather_code,wind_gusts_10m';
            const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pos.lat}&longitude=${pos.lon}&current=${vars}&hourly=${vars}&past_hours=6&forecast_hours=14&timezone=auto`)
                .catch(() => { throw new Error('Hava durumu alınamadı. İnternet bağlantını kontrol et.'); });
            if (!res.ok) throw new Error('Hava durumu servisi şu an yanıt vermiyor.');
            const data = O2.parseWeather(await res.json());
            if (store().on) patch({ ...pos, at: Date.now(), data });
        } catch (e) {
            lastError = e.message;
        }
        loading = false;
        // Yalnızca kartları yenile: ekranı baştan çizmek kaydırma konumunu ve açık formu bozar
        document.querySelectorAll('.o2-weather-slot').forEach(el => { el.innerHTML = inner(el.dataset.compact === '1'); });
    }

    O2.weatherOn = () => { patch({ on: true, hidden: false }); O2.haptic(10); lastTry = 0; O2.redrawWeather(); };
    O2.weatherOff = () => { LS.set(KEY, { on: false, hidden: true }); lastError = ''; O2.redrawWeather(); O2.toast('Hava durumu kapatıldı · Kardiyo ekranından açabilirsin'); };
    O2.weatherRetry = () => { lastTry = 0; O2.redrawWeather(); };
    O2.redrawWeather = () => document.querySelectorAll('.o2-weather-slot').forEach(el => { el.innerHTML = inner(el.dataset.compact === '1'); });

    const LEVELS = [['var(--o2-green)', 'Dışarı çık'], ['var(--o2-orange)', 'Dikkatli çık'], ['var(--o2-red)', 'Şimdi evde kal']];

    function inner(compact) {
        const s = store();
        if (!s.on) {
            if (compact && s.hidden) return '';
            return `<div class="o2-card o2-weather"><div class="o2-weather-top"><span>🌦️</span><div style="flex:1"><h5>Koşuya çıkılır mı?</h5><p>Buzlanma, soğuk ve yağmura göre öneri. Yaklaşık konumun Open-Meteo'ya gönderilir.</p></div>
                ${compact ? `<button class="o2-icon-btn" style="width:30px;height:30px;flex-shrink:0" onclick="O2.weatherOff()" aria-label="Gizle">${I('close')}</button>` : ''}</div>
                <button class="o2-btn o2-btn-ghost o2-btn-sm" onclick="O2.weatherOn()">Hava durumunu aç</button></div>`;
        }
        const age = Date.now() - (s.at || 0);
        if (age > FRESH_MS && !loading && Date.now() - lastTry > RETRY_MS) setTimeout(refresh, 0);
        if (!s.data || age > STALE_MS) {
            return `<div class="o2-card o2-weather"><div class="o2-weather-top"><span>🌦️</span><div style="flex:1"><h5>${lastError ? 'Hava durumu yok' : 'Hava durumu alınıyor…'}</h5><p>${esc(lastError || 'Konumun ve tahmin yükleniyor')}</p></div></div>
                ${lastError ? `<button class="o2-btn o2-btn-ghost o2-btn-sm" onclick="O2.weatherRetry()">Tekrar dene</button> <button class="o2-btn o2-btn-ghost o2-btn-sm" onclick="O2.weatherOff()">Kapat</button>` : ''}</div>`;
        }
        const { now } = s.data, k = sky(now.code), r = O2.rateWeather(now), better = betterHour(s.data);
        const [color, verdict] = LEVELS[r.level];
        return `<div class="o2-card o2-weather" style="--w:${color}">
            <div class="o2-weather-top"><span>${k.icon}</span><b>${Math.round(now.temp)}°</b>
                <div style="flex:1"><h5>${k.label}</h5><p>Hissedilen ${Math.round(now.feels)}° · rüzgâr ${Math.round(now.gust)} km/s</p></div>
                ${compact ? '' : `<button class="o2-link" onclick="O2.weatherOff()">Kapat</button>`}</div>
            <p class="o2-weather-tip"><b>${verdict}.</b> ${esc(r.why)}.${better ? ` Daha uygun saat: <b>${String(better.hour).padStart(2, '0')}:00</b> (${Math.round(better.temp)}°).` : ''}${r.level < 2 ? `<br>${outfit(now.feels)}.` : ''}</p>
            ${compact ? `<button class="o2-btn o2-btn-ghost o2-btn-sm" onclick="${r.level === 2 ? 'O2.indoorSheet()' : 'O2.cardioSheet()'}">${I(r.level === 2 ? 'flame' : 'run')}${r.level === 2 ? 'Evde kardiyo yap' : 'Kardiyoya başla'}</button>` : ''}
        </div>`;
    }
    O2.weatherCard = (compact = false) => `<div class="o2-weather-slot" data-compact="${compact ? 1 : 0}">${inner(compact)}</div>`;

    // ==========================================
    // 🏠 EV KARDİYOSU: 1 dk ısınma, 40 sn çalış / 20 sn dinlen, 1 dk soğuma
    // ==========================================
    const WARM = 60, WORK = 40, REST = 20, COOL = 60, MIN_SAVE_SEC = 120;
    const INDOOR = {
        kolay: { label: 'Nazik başlangıç', desc: '10 dk · düşük tempo', met: 4.5, rounds: 8, moves: [
            ['Yerinde yürüyüş', 'Dizleri bel hizasına doğru kaldır, kolları salla.'], ['Yana adım', 'Sağa sola adım at, kolları yana aç.'],
            ['Topuk kalçaya', 'Topuklarını sırayla kalçana çek.'], ['Duvarda şınav', 'Ellerin duvarda, gövden düz.']] },
        sessiz: { label: 'Sessiz kardiyo', desc: '15 dk · zıplama yok', met: 6, rounds: 13, moves: [
            ['Hızlı diz çekme', 'Yerinde, zıplamadan hızlı tempo.'], ['Vücut ağırlığıyla squat', 'Kalçanı geriye it, topuklara bas.'],
            ['Gölge boksu', 'Karnın sıkı, yumrukları seri at.'], ['Geriye lunge', 'Sırayla geri adım, ön diz bileğin üstünde.'], ['Yavaş dağcı', 'Şınav duruşunda dizleri sırayla göğse çek.']] },
        hiit: { label: 'HIIT', desc: '15 dk · yüksek tempo', met: 8, rounds: 13, moves: [
            ['Jumping jack', 'Kolları tam yukarı aç, yumuşak in.'], ['Yüksek diz koşusu', 'Ayak ucunda, dizler bel hizasında.'],
            ['Dağcı', 'Kalça alçak, dizler hızlı göğse.'], ['Patenci sıçrayışı', 'Yana sıçra, tek ayak üstünde dengelen.'], ['Squat sıçrama', 'Patlayıcı kalk, sessizce in.']] }
    };
    const totalSec = (w) => WARM + w.rounds * (WORK + REST) + COOL;

    // Geçen süreye göre içinde bulunulan bölüm
    O2.indoorPhase = (key, sec) => {
        const w = INDOOR[key], work = w.rounds * (WORK + REST);
        if (sec < WARM) return { id: 'warm', type: 'warm', title: 'Isınma', hint: 'Yerinde yürü, omuzlarını ve kalçanı çevir.', left: WARM - sec, len: WARM };
        if (sec >= WARM + work) return { id: 'cool', type: 'cool', title: 'Soğuma', hint: 'Yavaşça yürü, derin nefes al, bacaklarını esnet.', left: Math.max(0, totalSec(w) - sec), len: COOL };
        const t = sec - WARM, round = Math.floor(t / (WORK + REST)), inRound = t % (WORK + REST);
        if (inRound < WORK) { const [title, hint] = w.moves[round % w.moves.length]; return { id: `w${round}`, type: 'work', title, hint, left: WORK - inRound, len: WORK, round: round + 1 }; }
        const last = round + 1 === w.rounds;
        return { id: `r${round}`, type: 'rest', title: 'Dinlen', hint: last ? 'Son tur bitti, sırada soğuma var.' : `Sırada: ${w.moves[(round + 1) % w.moves.length][0]}`, left: WORK + REST - inRound, len: REST, round: round + 1 };
    };

    O2.indoorListHTML = () => `
        <div class="o2-section-head" style="margin-top:22px"><h3>Evde kardiyo</h3></div>
        <div class="o2-list">${Object.entries(INDOOR).map(([k, w]) => `
            <div class="o2-row is-tap" onclick="O2.indoorStart('${k}')"><div class="o2-row-idx" style="color:var(--o2-orange)">${I('flame')}</div>
                <div class="o2-row-main"><h5>${w.label}</h5><p>${w.desc}</p></div>${I('chev', 'chev')}</div>`).join('')}</div>`;
    O2.indoorSheet = () => O2.sheet('Evde kardiyo', `<p style="margin:0;color:var(--o2-text-2);font-size:13px;line-height:1.55">Ekipman gerekmez. 40 saniye çalış, 20 saniye dinlen; seans geçmişine ve haftalık hedefine işlenir.</p>${O2.indoorListHTML()}`);

    let W = null, ticker = null, wakeLock = null;
    const bodyWeight = () => parseFloat((LS.get('olympus_profile', {}) || {}).w) || 80;
    const kcalOf = (sec) => Math.round(INDOOR[W.key].met * bodyWeight() * sec / 3600);

    O2.indoorStart = (key) => {
        O2.closeSheet(true);
        const w = INDOOR[key], layer = $('o2-cardio');
        W = { key, startedAt: Date.now(), ms: 0, last: Date.now(), paused: false, phase: '' };
        layer.classList.remove('hidden');
        if (O2.markLayer) O2.markLayer();
        layer.innerHTML = `
            <div class="o2-player-top">
                <button class="o2-icon-btn" onclick="O2.indoorFinish()" aria-label="Bitir">${I('close')}</button>
                <div class="o2-player-clock"><strong>${w.label}</strong><small id="o2-in-total"></small></div>
                <span style="width:40px"></span>
            </div>
            <div class="o2-indoor" id="o2-in-body"></div>
            <div class="o2-player-foot" style="grid-template-columns:1fr 1fr">
                <button class="o2-btn o2-btn-ghost" id="o2-in-pause" onclick="O2.indoorPause()">${I('pause')}Duraklat</button>
                <button class="o2-btn o2-btn-gold" onclick="O2.indoorFinish()">${I('check')}Bitir</button>
            </div>`;
        O2.haptic([30, 60, 30]);
        lock();
        clearInterval(ticker);
        ticker = setInterval(tick, 250);
        tick();
    };

    async function lock() {
        try {
            if (!('wakeLock' in navigator)) return;
            const l = await navigator.wakeLock.request('screen');
            if (W) wakeLock = l; else l.release();
        } catch (e) { }
    }

    function tick() {
        if (!W || W.paused) return;
        const now = Date.now();
        W.ms += now - W.last; W.last = now;
        const sec = W.ms / 1000, total = totalSec(INDOOR[W.key]);
        if (sec >= total) { W.ms = total * 1000; return save(); }
        draw(sec, total);
    }

    function draw(sec, total) {
        const p = O2.indoorPhase(W.key, sec);
        const color = p.type === 'work' ? 'var(--o2-orange)' : 'var(--o2-green)';
        if (p.id !== W.phase) {
            W.phase = p.id;
            $('o2-in-body').innerHTML = `
                <div class="o2-eyebrow" style="color:${color}">${p.type === 'work' ? 'Çalış' : p.type === 'rest' ? 'Dinlen' : p.title}</div>
                <div id="o2-in-ring">${O2.ring({ pct: 1, size: 220, stroke: 12, color, center: '<strong id="o2-in-left"></strong><span>SANİYE</span>' })}</div>
                <h2>${esc(p.title)}</h2><p>${esc(p.hint)}</p>
                <small>${p.round ? `Tur ${p.round} / ${INDOOR[W.key].rounds}` : ''}</small>`;
            O2.haptic(p.type === 'work' ? [60, 60, 60] : 40);
            if (O2.voice) O2.voice(p.type === 'rest' ? `Dinlen. ${p.hint}` : p.title);
        }
        const bar = document.querySelector('#o2-in-ring .o2-ring-bar');
        if (bar) { const len = parseFloat(bar.getAttribute('stroke-dasharray')); bar.style.transition = 'none'; bar.style.strokeDashoffset = len * (1 - p.left / p.len); }
        $('o2-in-left').textContent = Math.ceil(p.left);
        $('o2-in-total').textContent = `${O2.fmtClock(total - sec)} KALDI · ${kcalOf(sec)} KCAL`;
    }

    O2.indoorPause = () => {
        if (!W) return;
        W.paused = !W.paused;
        W.last = Date.now();
        $('o2-in-pause').innerHTML = W.paused ? `${I('play')}Devam et` : `${I('pause')}Duraklat`;
        O2.haptic(20);
        if (!W.paused) lock();
    };
    // Ekran kapanır ya da başka uygulamaya geçilirse süre işlemesin
    document.addEventListener('visibilitychange', () => { if (document.hidden && W && !W.paused) O2.indoorPause(); });

    O2.indoorFinish = () => {
        if (!W) return close();
        if (W.ms / 1000 < MIN_SAVE_SEC) {
            if (confirm('2 dakikadan kısa bir seans kaydedilmez. Kapatılsın mı?')) close();
            return;
        }
        if (confirm('Kardiyo bitirilsin ve kaydedilsin mi?')) save();
    };

    function save() {
        const w = INDOOR[W.key], now = new Date(), durationSec = Math.round(W.ms / 1000);
        const rec = {
            id: 'o2c_' + W.startedAt, type: 'cardio', kind: 'indoor', title: `Ev kardiyosu · ${w.label}`,
            dayKey: O2.dayKey(now), startedAt: W.startedAt, endedAt: now.getTime(), durationSec, distanceKm: 0, paceSec: null,
            splits: [], route: [], kcal: kcalOf(durationSec), volume: 0, setCount: 0, muscles: [], prs: [], exercises: []
        };
        O2.saveSessions([...O2.sessions(), rec]);
        // Klasik ekranın kardiyo geçmişiyle uyum
        const past = LS.get('olympus_past_workouts', []) || [];
        past.push({ id: rec.id, date: O2.trDate(now), time: now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), title: rec.title, duration: O2.fmtClock(durationSec) });
        LS.set('olympus_past_workouts', past);
        O2.cloudSave();
        if (typeof window.addOlympusPoints === 'function') window.addOlympusPoints(50, 'Kardiyo');
        close();
        if (O2.voice) O2.voice('Tebrikler, seans tamamlandı.');
        O2.render();
        O2.sessionSheet(rec.id);
    }

    function close() {
        clearInterval(ticker);
        if (wakeLock) { wakeLock.release().catch(() => { }); wakeLock = null; }
        W = null;
        $('o2-cardio').classList.add('hidden');
        $('o2-cardio').innerHTML = '';
    }
})();
