// Kamp: canlı sahne, sefer planı, çanta, rota ve el yazısı defter.
// Kayıt anahtarları eski deri defterle aynıdır: olympus_camp_items / _diary_entries / _plans / _routes
(function () {
    const $ = (id) => document.getElementById(id);
    const root = () => $('camp-book-screen');
    const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
    const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { say('Telefonun kayıt alanı doldu. Eski bir fotoğraflı anıyı sil.'); return false; } };
    const esc = (v) => escapeHTML(v);
    const buzz = (p) => { if (navigator.vibrate) navigator.vibrate(p); };
    const say = (t) => { if (window.O2 && O2.toast) O2.toast(t, 'tent'); };
    const O = (n) => window.O2 && O2.icon ? O2.icon(n) : '';
    const DAY = 864e5, rad = Math.PI / 180;
    const nf = (n, d = 0) => Number(n).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
    const hm = (d) => d ? d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '—';

    // ==========================================
    // ☀️ GÜNEŞ VE AY (internetsiz hesap)
    // ==========================================
    function sunTimes(lat, lon, date = new Date()) {
        const noon = new Date(date); noon.setHours(12, 0, 0, 0);
        const J = noon.getTime() / DAY + 2440587.5, n = Math.round(J - 2451545 - .0009 + lon / 360), js = n + .0009 - lon / 360;
        const M = (357.5291 + .98560028 * js) % 360, C = 1.9148 * Math.sin(M * rad) + .02 * Math.sin(2 * M * rad) + .0003 * Math.sin(3 * M * rad);
        const l = (M + C + 282.9372) % 360, tr = 2451545 + js + .0053 * Math.sin(M * rad) - .0069 * Math.sin(2 * l * rad), dec = Math.asin(Math.sin(l * rad) * Math.sin(23.44 * rad));
        const at = (alt) => { const c = (Math.sin(alt * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec)); return Math.abs(c) > 1 ? null : Math.acos(c) / rad / 360; };
        const d = (j) => new Date((j - 2440587.5) * DAY), h = at(-.833), g = at(6), t = at(-6);
        return { rise: h && d(tr - h), set: h && d(tr + h), gold: g && d(tr + g), dawn: t && d(tr - t), dusk: t && d(tr + t) };
    }
    function moon(date = new Date()) {
        const age = ((date.getTime() / DAY + 2440587.5 - 2451550.1) / 29.530588853 % 1 + 1) % 1, light = (1 - Math.cos(age * 2 * Math.PI)) / 2;
        const name = ['Yeni ay', 'Hilal', 'İlk dördün', 'Büyüyen ay', 'Dolunay', 'Küçülen ay', 'Son dördün', 'Hilal'][Math.round(age * 8) % 8];
        return { age, light, name };
    }

    // ==========================================
    // 📍 KONUM VE HAVA
    // ==========================================
    let env = get('camp_env', null); // { lat, lon, alt, t, place, w }
    const WX = (c) => c === 0 ? 'Açık' : c <= 2 ? 'Parçalı bulutlu' : c === 3 ? 'Kapalı' : c <= 48 ? 'Sisli' : c <= 67 || (c >= 80 && c <= 82) ? 'Yağmurlu' : c <= 77 || c === 85 || c === 86 ? 'Karlı' : 'Fırtınalı';
    async function forecast(lat, lon) {
        const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max&timezone=auto&forecast_days=10`);
        if (!r.ok) throw new Error('hava ' + r.status);
        return r.json();
    }
    async function locate() {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(async (p) => {
            env = { ...(env || {}), lat: p.coords.latitude, lon: p.coords.longitude, alt: p.coords.altitude, acc: p.coords.accuracy, t: Date.now() };
            try { const j = await forecast(env.lat, env.lon); env.w = j; env.wt = Date.now(); if (env.alt === null || env.alt === undefined) env.alt = j.elevation; } catch (e) { console.warn('Kamp havası alınamadı:', e); }
            put('camp_env', env);
            if (isOpen() && tab === 'kamp') paint();
        }, (e) => { console.warn('Kamp konumu alınamadı:', e.message); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 6e5 });
    }
    const tonight = () => { const d = env && env.w && env.w.daily; return d && Date.now() - (env.wt || 0) < 6 * 36e5 ? { low: d.temperature_2m_min[1] ?? d.temperature_2m_min[0], rain: d.precipitation_probability_max[0], gust: d.wind_gusts_10m_max[0] } : null; };
    const sleepTip = (low) => low <= -5 ? 'Kış tulumu ve kalın mat şart; matarayı tulumun içine al.' : low <= 3 ? '0 derece konforlu tulum, bere ve yün çorap al.' : low <= 10 ? 'Üç mevsim tulumu yeter, polar yanında olsun.' : low <= 17 ? 'İnce tulum yeter.' : 'Battaniye ya da ince pike yeter, sineklik unutma.';

    // ==========================================
    // 🏔️ SAHNE
    // ==========================================
    function phase() {
        const now = new Date(), s = sunTimes(env ? env.lat : 39.9, env ? env.lon : 32.8, now);
        const near = (t, m) => t && Math.abs(now - t) < m * 6e4;
        const light = s.rise && now > s.rise && now < s.set;
        const p = near(s.set, 45) || near(s.rise, 45) ? 'dusk' : light ? 'day' : 'night';
        const span = light ? (now - s.rise) / (s.set - s.rise) : (() => { const n = 24 * 36e5 - (s.set - s.rise), a = now > s.set ? now - s.set : now - s.set + 24 * 36e5; return a / n; })();
        return { p, light, x: Math.max(.04, Math.min(.96, span || .5)), s };
    }
    const SKY = {
        night: { sky: ['#070d18', '#13233a', '#24405a'], hill: ['#1a3146', '#12253a', '#0b1812'], tree: '#08120d' },
        dusk: { sky: ['#1c2547', '#a4506a', '#f0a35e'], hill: ['#6b4766', '#3d3350', '#141a16'], tree: '#0e1410' },
        day: { sky: ['#3f83ad', '#86bccf', '#dcebdc'], hill: ['#7fa8a6', '#4f7f6d', '#244a36'], tree: '#17382a' }
    };
    function trees(seed, y, n, h, fill) {
        let out = '', r = seed;
        const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < n; i++) {
            const x = (i + rnd() * .8) * (390 / n), t = h * (.6 + rnd() * .6), w = t * .34, b = y + rnd() * 14;
            out += `M${x.toFixed(0)} ${(b - t).toFixed(0)}l${(w * .55).toFixed(0)} ${(t * .42).toFixed(0)}h-${(w * .2).toFixed(0)}l${(w * .4).toFixed(0)} ${(t * .32).toFixed(0)}h-${(w * .2).toFixed(0)}l${(w * .45).toFixed(0)} ${(t * .3).toFixed(0)}h-${(w * 2).toFixed(0)}l${(w * .45).toFixed(0)}-${(t * .3).toFixed(0)}h-${(w * .2).toFixed(0)}l${(w * .4).toFixed(0)}-${(t * .32).toFixed(0)}h-${(w * .2).toFixed(0)}z`;
        }
        return `<path fill="${fill}" d="${out}"/>`;
    }
    function scene() {
        const f = phase(), c = SKY[f.p], lit = f.p !== 'day', m = moon();
        const cx = 30 + f.x * 330, cy = 268 - Math.sin(f.x * Math.PI) * 90;
        const stars = f.p === 'night' ? Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 83 + 17) % 390}" cy="${(i * 47 + 11) % 190}" r="${i % 7 === 0 ? 1.5 : .8}" opacity="${.35 + (i % 5) * .13}"/>`).join('') : '';
        const orb = f.light ? `<circle cx="${cx}" cy="${cy}" r="20" fill="${f.p === 'dusk' ? '#ffd9a0' : '#fff3cf'}"/>`
            : `<g transform="translate(${cx} ${cy})"><circle r="15" fill="#f0ead8" opacity=".12"/><path transform="scale(${m.age < .5 ? 1 : -1} 1)" fill="#f0ead8" d="M0-15A15 15 0 0 1 0 15A${(15 * Math.abs(Math.cos(m.age * 2 * Math.PI))).toFixed(1)} 15 0 0 ${m.light < .5 ? 0 : 1} 0-15z"/></g>`;
        return `<svg class="kmp-scene" viewBox="0 0 390 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <defs><linearGradient id="kmpSky" x1="0" y1="0" x2="0" y2="1">${c.sky.map((x, i) => `<stop offset="${i * .42}" stop-color="${x}"/>`).join('')}</linearGradient>
            <radialGradient id="kmpGlow"><stop offset="0" stop-color="#ff9a3d" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient></defs>
            <rect width="390" height="430" fill="url(#kmpSky)"/><g fill="#fff">${stars}</g>${orb}
            <path fill="${c.hill[0]}" d="M0 262 48 214l34 26 58-72 46 52 30-24 62 58 44-36 68 52v160H0z"/>
            <path fill="${c.hill[1]}" d="M0 300c44-28 82-34 126-14s88 10 132-12 92-14 132 8v148H0z"/>${trees(7, 322, 26, 46, c.hill[1])}
            <path fill="${c.hill[2]}" d="M0 346c70-22 130-18 200-8s130 4 190-12v104H0z"/>${trees(41, 358, 9, 92, c.tree).replace('<path', '<path transform="translate(-24 0)"')}
            ${lit ? '<ellipse cx="262" cy="366" rx="120" ry="62" fill="url(#kmpGlow)"/>' : ''}
            <g transform="translate(150 306)"><path fill="${lit ? '#e8923f' : '#c9713a'}" d="M46 0 100 62H0z"/><path fill="${lit ? '#ffd08a' : '#7c3f22'}" d="M46 0 64 62H32z"/><path fill="${lit ? '#a4572a' : '#a35429'}" d="M46 0 100 62H64z"/></g>
            <g transform="translate(276 350)"><path stroke="#3b2417" stroke-width="5" stroke-linecap="round" d="M-15 17 15 9M-15 9 15 17"/>${lit ? '<g class="kmp-flame"><path fill="#ff7a2f" d="M0-22c10 11 14 18 14 25a14 12 0 0 1-28 0c0-8 8-12 14-25z"/><path fill="#ffd166" d="M1-7c5 6 7 9 7 13a7.500 7 0 0 1-15 0c0-5 5-6 8-13z"/></g>' : '<path fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round" d="M0 0c-6-10 6-14 0-26"/>'}</g>
        </svg>`;
    }

    // ==========================================
    // 🧭 EKRAN
    // ==========================================
    const TABS = [['kamp', 'Kamp'], ['canta', 'Çanta'], ['rota', 'Rota'], ['defter', 'Defter']];
    let tab = 'kamp', clock = null;
    const isOpen = () => root() && !root().classList.contains('hidden');
    window.openCampBook = () => {
        root().classList.remove('hidden');
        root().style.display = '';
        if (window.O2 && O2.markLayer) O2.markLayer();
        tab = get('camp_live', null) ? 'rota' : 'kamp';
        paint();
        if (!env || Date.now() - env.t > 30 * 6e4) locate();
        clearInterval(clock);
        clock = setInterval(() => { if (isOpen() && tab === 'kamp' && !document.hidden && !$('kmp-form')) paint(true); }, 6e4);
    };
    window.closeCampBook = () => {
        stopFire(); stopSos(); clearInterval(clock); offCompass();
        dropMap();
        root().classList.add('hidden');
    };
    const K = window.Kamp = {};
    K.tab = (t) => { if (t === tab) return; tab = t; buzz(8); paint(); };
    function paint(still) {
        const el = root(), old = el.querySelector('.kmp-body'), top = still && old ? old.scrollTop : 0;
        dropMap();
        el.innerHTML = `<div class="kmp ${tab === 'kamp' ? 'is-scene' : ''}">
            <button class="kmp-x" onclick="closeCampBook()" aria-label="Kampı kapat">${O('close')}</button>
            <div class="kmp-body ${still ? '' : 'in'}">${{ kamp: campView, canta: bagView, rota: routeView, defter: diaryView }[tab]()}</div>
            <nav class="kmp-nav" aria-label="Kamp bölümleri">${TABS.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" ${k === tab ? 'aria-current="page"' : ''} onclick="Kamp.tab('${k}')">${l}</button>`).join('')}</nav>
        </div>`;
        const body = el.querySelector('.kmp-body');
        const veil = () => el.firstElementChild.classList.toggle('scrolled', body.scrollTop > (tab === 'kamp' ? 300 : 12));
        body.scrollTop = top; body.onscroll = veil; veil();
        if (tab === 'rota') afterRoute();
    }

    // ---------- Kamp ----------
    const plans = () => get('olympus_camp_plans', []).slice().sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
    const daysTo = (iso) => { const a = new Date(iso), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((a - b) / DAY); };
    const trDay = (d) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
    function campView() {
        const list = plans(), next = list.find(p => daysTo(p.datetime) >= -(p.nights || 1)), f = phase(), m = moon(), n = tonight(), d = next && daysTo(next.datetime);
        const left = f.light ? Math.max(0, f.s.set - Date.now()) / 6e4 : 0, w = env && env.w && env.w.current;
        const later = list.filter(p => p !== next && daysTo(p.datetime) >= 0);
        return `
        <header class="kmp-hero" data-phase="${f.p}">${scene()}
            <div class="kmp-hero-t">${next ? `<p>${d > 0 ? trDay(next.datetime) : 'Kamp zamanı'}</p><h1>${esc(next.text)}</h1><strong>${d > 1 ? `${d} gün kaldı` : d === 1 ? 'Yarın yola çıkıyorsun' : d === 0 ? 'Bugün' : 'Kamptasın'}</strong>` : '<p>Henüz bir sefer yok</p><h1>Nereye gidiyoruz?</h1>'}</div>
        </header>
        <section class="kmp-pad">
            <div class="kmp-row2">
                <button class="kmp-btn ember" onclick="Kamp.fire()">Ateşi yak</button>
                <button class="kmp-btn" onclick="Kamp.planForm()">${next ? 'Yeni sefer' : 'Sefer planla'}</button>
            </div>
            <div id="kmp-plan"></div>
            ${next ? destination(next, d) : ''}
            <h2>Gökyüzü</h2>
            <div class="kmp-sky"><div><b>${hm(f.s.rise)}</b><span>Gün doğumu</span></div><div><b>${hm(f.s.gold)}</b><span>Altın saat</span></div><div><b>${hm(f.s.set)}</b><span>Gün batımı</span></div></div>
            <p class="kmp-say">${f.light ? `Işığın bitmesine <b>${Math.floor(left / 60)} saat ${Math.round(left % 60)} dakika</b> var. Çadırı gün batımından en az bir saat önce kur.` : `${f.s.dusk && Date.now() > f.s.set && Date.now() < f.s.dusk ? `Güneş battı, <b>${hm(f.s.dusk)}</b> gibi hava tamamen kararır.` : `Hava karanlık. İlk aydınlık: <b>${hm(f.s.dawn)}</b>.`}`} Ay: <b>${m.name}</b>, yüzde ${Math.round(m.light * 100)} aydınlık${m.light < .25 ? '; yıldız için güzel gece' : m.light > .8 ? '; fener olmadan da yol seçilir' : ''}.${env ? '' : ' Saatler Ankara\'ya göre; konum izni verince bulunduğun yere göre hesaplanır.'}</p>
            <h2>Bu gece, burada</h2>
            ${n ? `<div class="kmp-sky"><div><b>${nf(n.low)}°</b><span>En düşük</span></div><div><b>%${nf(n.rain)}</b><span>Yağış</span></div><div><b>${nf(n.gust)}</b><span>Rüzgâr km/s</span></div></div>
            <p class="kmp-say">${w ? `Şu an ${nf(w.temperature_2m)}°, ${WX(w.weather_code).toLocaleLowerCase('tr')}. ` : ''}${sleepTip(n.low)}${n.gust >= 50 ? ' Rüzgâr sert: gergi iplerini çift kazıkla, ateş yakma.' : ''}${n.rain >= 60 ? ' Yağış bekleniyor: dere yatağına çadır kurma.' : ''}</p>` : '<p class="kmp-say">Hava bilgisi için konum izni ve internet gerekiyor. <button class="kmp-link" onclick="Kamp.refresh()">Yenile</button></p>'}
            ${later.length ? `<h2>Sıradaki seferler</h2>${later.map(p => `<div class="kmp-line"><div><b>${esc(p.text)}</b><span>${trDay(p.datetime)} · ${daysTo(p.datetime)} gün</span></div><button class="kmp-del" onclick="Kamp.delPlan(${+p.id})" aria-label="${esc(p.text)} seferini sil">${O('close')}</button></div>`).join('')}` : ''}
            <h2>Acil durum</h2>
            <div class="kmp-sos"><div><span>Konumun</span><b>${env ? `${env.lat.toFixed(5)}, ${env.lon.toFixed(5)}` : 'Bilinmiyor'}</b><small>${env ? `${env.alt !== null && env.alt !== undefined ? `Yükseklik ${nf(env.alt)} m · ` : ''}${new Date(env.t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'Konum izni ver'}</small></div>
                <div class="kmp-row3"><a class="kmp-btn red" href="tel:112">112'yi ara</a><button class="kmp-btn" onclick="Kamp.shareSpot()">Konumu paylaş</button><button class="kmp-btn" onclick="Kamp.sos()">SOS ışığı</button></div></div>
            <h2>El kitabı</h2>
            ${GUIDE.map(([t, x]) => `<details class="kmp-guide"><summary>${t}</summary><p>${x}</p></details>`).join('')}
        </section>`;
    }
    function destination(p, d) {
        const bag = bagItems(), ok = bag.filter(i => i.done).length, dw = p.w && p.w.daily, i = dw ? dw.time.indexOf(localDay(p.datetime)) : -1;
        return `<div class="kmp-trip"><div class="kmp-trip-h"><div><b>${p.place ? esc(p.place) : esc(p.text)}</b><span>${p.nights ? `${p.nights} gece` : 'Günübirlik'}</span></div><button class="kmp-del" onclick="Kamp.delPlan(${+p.id})" aria-label="Seferi sil">${O('close')}</button></div>
            ${i >= 0 ? `<p>${WX(dw.weather_code[i])}, gündüz ${nf(dw.temperature_2m_max[i])}°, gece ${nf(dw.temperature_2m_min[i])}°, yağış olasılığı %${nf(dw.precipitation_probability_max[i] || 0)}. ${sleepTip(dw.temperature_2m_min[i])}</p>` : p.lat ? `<p>${d > 9 ? 'Hava tahmini yola çıkmadan 9 gün önce burada görünür.' : 'Hava tahmini yükleniyor…'}</p>` : '<p>Yer haritada bulunamadı; il ya da ilçe adıyla yazarsan hava tahmini gelir.</p>'}
            <button class="kmp-bagline" onclick="Kamp.tab('canta')"><span>Çanta ${ok}/${bag.length}</span><i><em style="width:${bag.length ? ok / bag.length * 100 : 0}%"></em></i></button></div>`;
    }
    const localDay = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    K.refresh = () => { say('Konum alınıyor…'); locate(); };
    K.planForm = () => {
        const el = $('kmp-plan');
        if (el.innerHTML) { el.innerHTML = ''; return; }
        el.innerHTML = `<form id="kmp-form" class="kmp-form" onsubmit="Kamp.addPlan(event)">
            <label>Nereye?<input id="kmp-p" placeholder="Yedigöller, Bolu" required maxlength="60"></label>
            <div class="kmp-row2"><label>Gidiş<input type="date" id="kmp-d" min="${localDay(new Date())}" required></label><label>Gece<select id="kmp-n">${[0, 1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${n === 1 ? 'selected' : ''}>${n || 'Günübirlik'}</option>`).join('')}</select></label></div>
            <button class="kmp-btn ember">Seferi kur</button></form>`;
        $('kmp-p').focus();
    };
    K.addPlan = async (e) => {
        e.preventDefault();
        const p = { id: Date.now(), text: $('kmp-p').value.trim(), datetime: new Date($('kmp-d').value + 'T09:00').toISOString(), nights: +$('kmp-n').value };
        if (!p.text) return;
        put('olympus_camp_plans', [...get('olympus_camp_plans', []), p]);
        buzz([10, 30, 10]);
        paint();
        await placeWeather();
    };
    K.delPlan = (id) => { if (!confirm('Bu sefer silinsin mi?')) return; put('olympus_camp_plans', get('olympus_camp_plans', []).filter(p => p.id !== id)); paint(true); };
    // Yaklaşan seferin yerini bulup havasını alır
    let asking = false;
    async function placeWeather() {
        const p = plans().find(x => daysTo(x.datetime) >= 0);
        if (!p || asking || (p.wt && Date.now() - p.wt < 3 * 36e5) || (p.lat && daysTo(p.datetime) > 9)) return;
        asking = true;
        try {
            const upd = {};
            if (!p.lat && !p.noPlace) {
                const parts = p.text.split(/[,\-–]/).map(s => s.trim()).filter(Boolean);
                let hit = null;
                for (const q of [...new Set([p.text, ...parts])]) {
                    const j = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=tr&format=json`)).json();
                    hit = (j.results || []).find(r => r.country_code === 'TR') || (j.results || [])[0];
                    if (hit) break;
                }
                if (hit) Object.assign(upd, { lat: hit.latitude, lon: hit.longitude, place: [hit.name, hit.admin1].filter((v, i, a) => v && a.indexOf(v) === i).join(', ') });
                else upd.noPlace = true;
            }
            const lat = upd.lat || p.lat, lon = upd.lon || p.lon;
            if (lat && daysTo(p.datetime) <= 9) { const j = await forecast(lat, lon); upd.w = { daily: j.daily }; upd.wt = Date.now(); }
            put('olympus_camp_plans', get('olympus_camp_plans', []).map(x => x.id === p.id ? { ...x, ...upd } : x));
            if (isOpen() && tab === 'kamp' && !$('kmp-form')) paint(true);
        } catch (e) { console.warn('Sefer havası alınamadı:', e); } finally { asking = false; }
    }
    K.shareSpot = async () => {
        if (!env) return K.refresh();
        const url = `https://maps.google.com/?q=${env.lat.toFixed(6)},${env.lon.toFixed(6)}`, text = `Konumum: ${env.lat.toFixed(6)}, ${env.lon.toFixed(6)}`;
        try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); say('Konum kopyalandı'); } } catch (e) { if (e.name !== 'AbortError') say('Paylaşılamadı'); }
    };
    const GUIDE = [
        ['Çadır yeri seçmek', 'Düz ve hafif yüksek bir yer seç. Dere yatağından, tek başına duran ağaçtan ve kuru dal altından uzak dur. Kapıyı rüzgârın tersine çevir.'],
        ['Ateş yakmak', 'Önce yakmanın serbest olduğunu öğren; ormanlarda çoğu yerde ve yaz aylarında yasaktır. Çevresini iki metre temizle. İnce çalı, parmak kalınlığı dal, sonra odun sırasıyla büyüt. Bitince suyla söndür, elini yaklaştırıp soğuduğunu kontrol et.'],
        ['Suyu içilir hâle getirmek', 'Berrak suyu bile en az bir dakika fokurdatarak kaynat; 2.000 metrenin üstünde üç dakika. Bulanıksa önce bezden süz. Kaynatmak kimyasal kirliliği gidermez.'],
        ['Üşüme ve donma tehlikesi', 'Titreme, dil dolanması ve sakarlık hipotermi belirtisidir. Islak giysileri çıkar, gövdeyi sar, bilinci açıksa ılık ve şekerli içecek ver. Ovma, alkol verme, 112\'yi ara.'],
        ['Kaybolursan', 'Dur, otur, düşün. Bildiğin son noktayı hatırla. Hava kararıyorsa yürümeyi bırak, görünür bir yerde kal. Altı kısa düdük ya da ışık, bir dakika ara: uluslararası yardım işareti.'],
        ['Pusulasız yön bulmak', 'Kutup Yıldızı kuzeyi gösterir: Büyük Ayı\'nın kepçe ucundaki iki yıldızın arasını beş kat uzat. Gündüz, öğle vakti gölgen kuzeye düşer.'],
        ['Kene ve yılan', 'Uzun pantolon giy, paçayı çoraba sok, akşam vücudunu kontrol et. Keneyi çıplak elle tutma, ezme; en kısa sürede sağlık kuruluşuna git. Yılan sokmasında kes-em yapma, uzvu hareketsiz tut, 112\'yi ara.'],
        ['İz bırakmamak', 'Çöpünü geri götür, bulaşığı dereden uzakta yıka, tuvaleti sudan en az 60 metre uzakta ve 15-20 cm derine yap.']
    ];

    // ---------- Çanta ----------
    const CATS = ['Barınma', 'Uyku', 'Mutfak', 'Giyim', 'Güvenlik', 'Diğer'];
    const guess = (t) => /çadır|kazık|gergi|branda|tente|çekiç/i.test(t) ? 'Barınma' : /tulum|mat\b|yastık|battaniye/i.test(t) ? 'Uyku' : /ocak|gaz|tencere|bıçak|çakmak|su\b|matara|kahve|yemek|bardak|kibrit/i.test(t) ? 'Mutfak' : /mont|çorap|bere|polar|yağmurluk|bot|eldiven|iç giyim/i.test(t) ? 'Giyim' : /lamba|pil|ilk yardım|düdük|harita|powerbank|fener/i.test(t) ? 'Güvenlik' : 'Diğer';
    const bagItems = () => get('olympus_camp_items', null) || [['Çadır ve uyku tulumu', 'Barınma'], ['Kafa lambası ve pil', 'Güvenlik'], ['Kamp ocağı ve gaz', 'Mutfak'], ['Bıçak ve çakmak', 'Mutfak']].map(([text, cat], i) => ({ id: i + 1, text, cat, done: false }));
    function bagView() {
        const list = bagItems(), ok = list.filter(i => i.done).length, all = list.length && ok === list.length;
        return `<section class="kmp-pad kmp-top"><h1>Çanta</h1>
            <p class="kmp-say">${!list.length ? 'Çantan boş.' : all ? 'Her şey çantada. Yola çıkabilirsin.' : `${list.length} parçadan <b>${ok}</b> tanesi hazır.`}</p>
            <div class="kmp-prog"><em style="width:${list.length ? ok / list.length * 100 : 0}%"></em></div>
            <form class="kmp-add" onsubmit="Kamp.addItem(event)"><input id="kmp-item" placeholder="Malzeme ekle" maxlength="60" aria-label="Malzeme adı"><button class="kmp-btn ember">Ekle</button></form>
            ${CATS.map(c => { const l = list.filter(i => (i.cat || guess(i.text)) === c); return l.length ? `<h2>${c}</h2>${l.map(i => `<div class="kmp-item ${i.done ? 'on' : ''}"><button onclick="Kamp.check(${+i.id})" aria-pressed="${i.done}"><i>${O('check')}</i><span>${esc(i.text)}</span></button><button class="kmp-del" onclick="Kamp.delItem(${+i.id})" aria-label="${esc(i.text)} sil">${O('close')}</button></div>`).join('')}` : ''; }).join('')}
            <div class="kmp-row2" style="margin-top:22px"><button class="kmp-btn" onclick="Kamp.suggest()">Eksikleri öner</button><button class="kmp-btn" onclick="Kamp.unpack()" ${ok ? '' : 'disabled'}>İşaretleri kaldır</button></div></section>`;
    }
    K.check = (id) => { const l = bagItems(), i = l.find(x => x.id === id); if (!i) return; i.done = !i.done; put('olympus_camp_items', l); buzz(i.done ? [10, 30, 10] : 8); paint(true); };
    K.addItem = (e) => { e.preventDefault(); const t = $('kmp-item').value.trim(); if (!t) return; put('olympus_camp_items', [...bagItems(), { id: Date.now(), text: t, cat: guess(t), done: false }]); paint(true); $('kmp-item').focus({ preventScroll: true }); };
    K.delItem = (id) => { put('olympus_camp_items', bagItems().filter(i => i.id !== id)); paint(true); };
    K.unpack = () => { if (!confirm('Bütün işaretler kaldırılsın mı? Liste kalır.')) return; put('olympus_camp_items', bagItems().map(i => ({ ...i, done: false }))); paint(true); };
    // Öneri: yaklaşan seferin gecesi ve soğuğuna göre
    K.suggest = () => {
        const p = plans().find(x => daysTo(x.datetime) >= 0), n = p ? p.nights || 0 : 1, dw = p && p.w && p.w.daily, i = dw ? dw.time.indexOf(localDay(p.datetime)) : -1;
        const month = (p ? new Date(p.datetime) : new Date()).getMonth(), low = i >= 0 ? dw.temperature_2m_min[i] : [11, 0, 1].includes(month) ? -4 : [2, 3, 10].includes(month) ? 3 : [4, 9].includes(month) ? 8 : 14, wet = i >= 0 ? dw.precipitation_probability_max[i] >= 40 : ![5, 6, 7].includes(month);
        const want = [['Su ve matara', 'Mutfak', 'su'], ['Atıştırmalık', 'Mutfak', 'atıştır'], ['İlk yardım çantası', 'Güvenlik', 'ilk yardım'], ['Düdük', 'Güvenlik', 'düdük'], ['Powerbank', 'Güvenlik', 'powerbank'], ['Kafa lambası ve pil', 'Güvenlik', 'lamba'], ['Çöp torbası', 'Diğer', 'çöp']];
        if (n) want.push(['Çadır, kazık ve gergi ipi', 'Barınma', 'çadır'], ['Uyku tulumu', 'Uyku', 'tulum'], ['Mat', 'Uyku', 'mat'], ['Kamp ocağı ve gaz', 'Mutfak', 'ocağı'], ['Tencere, kaşık, bardak', 'Mutfak', 'tencere'], [`Yedek çorap (${n + 1} çift)`, 'Giyim', 'çorap'], ['Tuvalet kâğıdı ve sabun', 'Diğer', 'tuvalet']);
        if (low <= 8) want.push(['Polar ya da kaz tüyü mont', 'Giyim', 'polar'], ['Bere ve eldiven', 'Giyim', 'bere']);
        if (low <= 0) want.push(['Termal iç giyim', 'Giyim', 'termal'], ['Termos', 'Mutfak', 'termos']);
        if (wet) want.push(['Yağmurluk', 'Giyim', 'yağmurluk'], ['Çanta için su geçirmez torba', 'Diğer', 'geçirmez']);
        if (low >= 12) want.push(['Güneş kremi ve şapka', 'Giyim', 'güneş'], ['Sinek ve kene kovucu', 'Güvenlik', 'kovucu']);
        const have = bagItems(), text = have.map(i => i.text.toLocaleLowerCase('tr')).join('|'), add = want.filter(([, , k]) => !new RegExp(`(^|[^a-zçğıöşü])${k}`, 'i').test(text));
        if (!add.length) return say('Listen eksiksiz görünüyor');
        put('olympus_camp_items', [...have, ...add.map(([t, cat], i) => ({ id: Date.now() + i, text: t, cat, done: false }))]);
        paint(true);
        say(`${add.length} parça eklendi`);
    };

    // ---------- Rota ----------
    let T = null, watch = null, tick = null, mapObj = null, lineObj = null, dotObj = null, heading = null;
    const dist = (a, b) => { const x = (b[1] - a[1]) * rad * Math.cos((a[0] + b[0]) / 2 * rad), y = (b[0] - a[0]) * rad; return Math.hypot(x, y) * 6371000; };
    const bearing = (a, b) => { const y = Math.sin((b[1] - a[1]) * rad) * Math.cos(b[0] * rad), x = Math.cos(a[0] * rad) * Math.sin(b[0] * rad) - Math.sin(a[0] * rad) * Math.cos(b[0] * rad) * Math.cos((b[1] - a[1]) * rad); return (Math.atan2(y, x) / rad + 360) % 360; };
    const DIR = ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'];
    const km = (m) => m < 1000 ? `${nf(m)} m` : `${nf(m / 1000, 2)} km`;
    const dur = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600); return `${h ? h + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
    const saveLive = () => put('camp_live', T && { ...T, saved: Date.now() });
    function onPos(pos) {
        const p = [pos.coords.latitude, pos.coords.longitude];
        env = { ...(env || {}), lat: p[0], lon: p[1], alt: pos.coords.altitude ?? (env && env.alt), t: Date.now() };
        if (!T || pos.coords.accuracy > 40) return;
        const last = T.pts[T.pts.length - 1];
        if (last) { const d = dist(last, p); if (d < 4 || d > 400) { if (d > 400 && ++T.jump > 3) { T.pts.push(p); T.jump = 0; } return; } T.m += d; }
        T.jump = 0;
        T.pts.push(p.map(v => +v.toFixed(6)));
        if (T.pts.length % 8 === 0) saveLive();
        if (mapObj) { lineObj.setLatLngs(T.pts); dotObj.setLatLng(p); mapObj.panTo(p); }
        live();
    }
    const onErr = (e) => { if (e.code === 1) { say('Konum izni verilmedi'); } };
    function listen() {
        if (window.O2 && O2.nativeTrack) O2.nativeTrack.start(onPos, onErr, 'Keşif');
        else if (navigator.geolocation) watch = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
        clearInterval(tick);
        tick = setInterval(live, 1000);
    }
    function unlisten() { if (window.O2 && O2.nativeTrack) O2.nativeTrack.stop(); else if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; clearInterval(tick); }
    K.startRoute = () => { T = { t0: Date.now(), m: 0, pts: [], pins: [], jump: 0 }; saveLive(); listen(); buzz([20, 40, 20]); paint(); };
    K.pin = (name) => {
        const p = T && T.pts[T.pts.length - 1];
        if (!p) return say('Konum bekleniyor');
        T.pins = [...T.pins.filter(x => x.name !== name), { name, p }];
        saveLive(); buzz([10, 30, 10]); paint(true);
    };
    K.endRoute = async (keep) => {
        if (window.O2 && O2.nativeTrack && O2.nativeTrack.drain) await O2.nativeTrack.drain();
        if (!T || !confirm(keep ? 'Keşif bitsin ve kaydedilsin mi?' : 'Bu keşif kaydedilmeden silinsin mi?')) return;
        unlisten();
        if (keep) {
            const step = Math.max(1, Math.ceil(T.pts.length / 200));
            put('olympus_camp_routes', [...get('olympus_camp_routes', []), { id: Date.now(), date: new Date().toLocaleDateString('tr-TR'), distance: (T.m / 1000).toFixed(2), duration: dur(Date.now() - T.t0), pts: T.pts.filter((_, i) => i % step === 0 || i === T.pts.length - 1).map(p => p.map(v => +v.toFixed(5))), pins: T.pins }]);
        }
        T = null;
        localStorage.removeItem('camp_live');
        paint();
    };
    K.delRoute = (id) => { if (!confirm('Bu keşif silinsin mi?')) return; put('olympus_camp_routes', get('olympus_camp_routes', []).filter(r => r.id !== id)); paint(true); };
    // Rotanın küçük çizimi
    function sketch(pts) {
        if (!pts || pts.length < 2) return '<div class="kmp-sketch"></div>';
        const la = pts.map(p => p[0]), lo = pts.map(p => p[1]), k = Math.cos(la[0] * rad), w = (Math.max(...lo) - Math.min(...lo)) * k || 1e-6, h = Math.max(...la) - Math.min(...la) || 1e-6, s = 52 / Math.max(w, h);
        const xy = pts.map(p => [32 + ((p[1] - Math.min(...lo)) * k - w / 2) * s, 32 - (p[0] - Math.min(...la) - h / 2) * s]);
        return `<svg class="kmp-sketch" viewBox="0 0 64 64" aria-hidden="true"><path d="M${xy.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}"/><circle cx="${xy[0][0]}" cy="${xy[0][1]}" r="3"/></svg>`;
    }
    const pinRows = () => T.pins.map((x, i) => `<div class="kmp-line"><div><b>${esc(x.name)}</b><span id="kmp-pin-${i}"></span></div><i class="kmp-arrow" id="kmp-arr-${i}">${O('run') && '<svg viewBox="0 0 24 24"><path d="M12 3 19 20l-7-4-7 4z"/></svg>'}</i></div>`).join('');
    function routeView() {
        const done = get('olympus_camp_routes', []).slice().reverse(), total = done.reduce((a, r) => a + (parseFloat(r.distance) || 0), 0);
        return `<section class="kmp-pad kmp-top"><h1>Rota</h1>
            ${T ? `<div class="kmp-live"><div><b id="kmp-m">0 m</b><span>Mesafe</span></div><div><b id="kmp-t">00:00</b><span>Süre</span></div><div><b id="kmp-a">—</b><span>Yükseklik</span></div></div>
            <div id="kmp-map"></div>
            <h2>Burayı işaretle</h2><div class="kmp-chips">${['Kamp yeri', 'Su', 'Araç', 'Manzara'].map(n => `<button onclick="Kamp.pin('${n}')">${n}</button>`).join('')}</div>
            ${T.pins.length ? `${pinRows()}${heading === null && window.DeviceOrientationEvent ? '<button class="kmp-link" onclick="Kamp.compass()">Okları telefonun yönüne göre çevir</button>' : ''}` : '<p class="kmp-say">Kampı işaretlersen dönüş yönünü ve mesafeyi gösteririm.</p>'}
            <div class="kmp-row2" style="margin-top:20px"><button class="kmp-btn" onclick="Kamp.endRoute(false)">Sil</button><button class="kmp-btn ember" onclick="Kamp.endRoute(true)">Bitir ve kaydet</button></div>`
            : `<p class="kmp-say">Yürüdüğün yolu çizer, kampın ve aracın yerini işaretler, geri dönüş yönünü gösterir. Harita görüntüsü internet ister; rota ve yön internetsiz çalışır.</p>
            <button class="kmp-btn ember wide" onclick="Kamp.startRoute()">Keşfe başla</button>`}
            <h2>Geçmiş keşifler${done.length ? ` <small>${done.length} keşif, ${nf(total, 1)} km</small>` : ''}</h2>
            ${done.map(r => `<div class="kmp-line">${sketch(r.pts)}<div><b>${esc(String(r.distance).replace('.', ','))} km</b><span>${esc(r.date)} · ${esc(r.duration)}${r.pins && r.pins.length ? ` · ${r.pins.map(p => esc(p.name)).join(', ')}` : ''}</span></div><button class="kmp-del" onclick="Kamp.delRoute(${+r.id})" aria-label="${esc(r.date)} keşfini sil">${O('close')}</button></div>`).join('') || '<p class="kmp-say">İlk keşfin burada çizimiyle duracak.</p>'}</section>`;
    }
    function live() {
        if (!T || !$('kmp-m')) return;
        $('kmp-m').textContent = km(T.m); $('kmp-t').textContent = dur(Date.now() - T.t0);
        $('kmp-a').textContent = env && env.alt !== null && env.alt !== undefined ? `${nf(env.alt)} m` : '—';
        const me = T.pts[T.pts.length - 1];
        T.pins.forEach((x, i) => {
            const a = $('kmp-pin-' + i), r = $('kmp-arr-' + i);
            if (!a || !me) return;
            const d = dist(me, x.p), b = bearing(me, x.p);
            a.textContent = d < 15 ? 'Buradasın' : `${km(d)}, ${DIR[Math.round(b / 45) % 8]} yönünde`;
            r.style.transform = `rotate(${b - (heading || 0)}deg)`;
        });
    }
    function afterRoute() {
        if (!T) return;
        const el = $('kmp-map'), at = T.pts[T.pts.length - 1] || (env ? [env.lat, env.lon] : [39.92, 32.85]);
        if (typeof L === 'undefined') { el.remove(); return live(); }
        mapObj = L.map(el, { zoomControl: false }).setView(at, 16);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 }).addTo(mapObj);
        lineObj = L.polyline(T.pts, { color: '#ff8a3d', weight: 5 }).addTo(mapObj);
        T.pins.forEach(x => L.circleMarker(x.p, { radius: 7, color: '#fff', weight: 2, fillColor: '#3f7d54', fillOpacity: 1 }).bindTooltip(x.name, { permanent: true, direction: 'top' }).addTo(mapObj));
        dotObj = L.circleMarker(at, { radius: 8, color: '#fff', weight: 3, fillColor: '#ff8a3d', fillOpacity: 1 }).addTo(mapObj);
        setTimeout(() => mapObj && mapObj.invalidateSize(), 250);
        live();
    }
    function dropMap() { if (mapObj) { mapObj.remove(); mapObj = lineObj = dotObj = null; } }
    const onHead = (e) => { const h = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : e.absolute && e.alpha !== null ? 360 - e.alpha : null; if (h !== null) { heading = h; live(); } };
    K.compass = async () => {
        try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return say('Pusula izni verilmedi'); } catch (e) { return say('Pusula açılamadı'); }
        heading = 0;
        window.addEventListener('deviceorientation', onHead);
        window.addEventListener('deviceorientationabsolute', onHead);
        paint(true);
    };
    function offCompass() { window.removeEventListener('deviceorientation', onHead); window.removeEventListener('deviceorientationabsolute', onHead); heading = null; }

    // ---------- Defter (eski deri defterin el yazısı burada yaşıyor) ----------
    let photo = null;
    const metaText = (m) => String(m || '').replace(/<br>/g, ' ').replace(/[📅⛅💨📍🌲]/gu, '').replace(/\s+/g, ' ').trim();
    function diaryView() {
        const list = get('olympus_camp_diary_entries', []).slice().reverse();
        return `<section class="kmp-pad kmp-top"><h1>Defter</h1>
            <form class="kmp-paper write" onsubmit="Kamp.write(event)"><span>${trDay(new Date())}</span>
                <textarea id="kmp-note" rows="5" placeholder="Ateşin sesi, ormanın kokusu, bugün aklında kalan…" aria-label="Günlük yazısı">${esc(sessionStorage.getItem('camp_draft') || '')}</textarea>
                <div id="kmp-ph">${photo ? `<img src="${photo}" alt="Eklenecek fotoğraf">` : ''}</div>
                <div class="kmp-paper-f"><label class="kmp-ink">Fotoğraf<input type="file" accept="image/*" hidden onchange="Kamp.photo(this)"></label><button class="kmp-ink solid">Deftere yaz</button></div></form>
            ${list.map(e => `<article class="kmp-paper"><span>${esc(e.date)}</span>${e.photo ? `<img src="${esc(e.photo)}" alt="Kamp anısı, ${esc(e.date)}" loading="lazy">` : ''}<p>${esc(e.text)}</p>${metaText(e.meta) ? `<small>${esc(metaText(e.meta))}</small>` : ''}<button class="kmp-del" onclick="Kamp.delNote(${+e.id})" aria-label="${esc(e.date)} anısını sil">${O('close')}</button></article>`).join('') || '<p class="kmp-say">Yazdıkların burada sayfa sayfa birikecek.</p>'}</section>`;
    }
    K.photo = (inp) => {
        const f = inp.files[0]; if (!f) return;
        const img = new Image(), url = URL.createObjectURL(f);
        img.onload = () => { const s = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); photo = c.toDataURL('image/jpeg', .62); URL.revokeObjectURL(url); $('kmp-ph').innerHTML = `<img src="${photo}" alt="Eklenecek fotoğraf">`; };
        img.onerror = () => say('Fotoğraf açılamadı');
        img.src = url;
    };
    K.write = (e) => {
        e.preventDefault();
        const text = $('kmp-note').value.trim();
        if (!text && !photo) return say('Önce birkaç kelime yaz');
        const w = env && env.w && Date.now() - (env.wt || 0) < 3 * 36e5 && env.w.current;
        const row = { id: Date.now(), date: new Date().toLocaleDateString('tr-TR'), meta: w ? `${nf(w.temperature_2m)}°, ${WX(w.weather_code)}, rüzgâr ${nf(w.wind_speed_10m)} km/s` : '', text };
        if (photo) row.photo = photo;
        if (!put('olympus_camp_diary_entries', [...get('olympus_camp_diary_entries', []), row])) return;
        photo = null;
        sessionStorage.removeItem('camp_draft');
        buzz([10, 30, 10]);
        paint();
    };
    K.delNote = (id) => { if (!confirm('Bu anı defterden silinsin mi?')) return; put('olympus_camp_diary_entries', get('olympus_camp_diary_entries', []).filter(x => x.id !== id)); paint(true); };
    document.addEventListener('input', (e) => { if (e.target.id === 'kmp-note') sessionStorage.setItem('camp_draft', e.target.value); });

    // ==========================================
    // 🔥 KAMP ATEŞİ (görüntü ve çıtırtı; ses o anda üretilir, dosya yok)
    // ==========================================
    let F = null;
    K.fire = () => {
        stopFire();
        const el = document.createElement('div');
        el.className = 'kmp-fire';
        el.innerHTML = `<canvas></canvas><button class="kmp-x" onclick="Kamp.fireOff()" aria-label="Ateşi söndür">${O('close')}</button><div class="kmp-fire-f"><div class="kmp-chips">${[15, 30, 60, 0].map(m => `<button data-m="${m}" onclick="Kamp.fireTime(${m})">${m ? m + ' dk' : 'Sürekli'}</button>`).join('')}</div></div>`;
        root().appendChild(el);
        const cv = el.querySelector('canvas'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        F = { el, end: 0, parts: [], raf: 0 };
        const size = () => { cv.width = el.clientWidth; cv.height = el.clientHeight; };
        size();
        const my = F;
        const draw = () => {
            if (F !== my) return;
            const w = cv.width, h = cv.height, x0 = w / 2, y0 = h * .72;
            if (my.end && Date.now() > my.end) return stopFire();
            g.globalCompositeOperation = 'source-over'; g.fillStyle = '#080604'; g.fillRect(0, 0, w, h);
            const gl = g.createRadialGradient(x0, y0 - 40, 10, x0, y0 - 40, w * (.85 + Math.random() * .03)); gl.addColorStop(0, 'rgba(255,130,40,.34)'); gl.addColorStop(1, 'rgba(255,130,40,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);
            g.strokeStyle = '#2c1a10'; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 - 82, y0 + 26); g.lineTo(x0 + 78, y0 + 6); g.moveTo(x0 - 78, y0 + 6); g.lineTo(x0 + 82, y0 + 26); g.stroke();
            for (let i = 0; i < (calm ? 1 : 4); i++) my.parts.push({ x: x0 + (Math.random() + Math.random() - 1) * 58, y: y0 + 6, r: 16 + Math.random() * 24, l: 1, v: 1.6 + Math.random() * 2.4, d: .012 + Math.random() * .014 });
            if (!calm && Math.random() < .12) my.parts.push({ x: x0 + (Math.random() - .5) * 60, y: y0 - 30, r: 1.6, l: 1, v: 3 + Math.random() * 2, d: .006, s: 1 });
            g.globalCompositeOperation = 'lighter';
            my.parts = my.parts.filter(p => p.l > 0);
            my.parts.forEach(p => {
                p.y -= p.v * (calm ? .4 : 1); p.x += (x0 - p.x) * .012 + Math.sin(p.y / 26) * (p.s ? 1.4 : .5); p.l -= p.d * (calm ? .4 : 1);
                if (p.s) { g.fillStyle = `rgba(255,190,90,${Math.max(0, p.l)})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); return; }
                const r = Math.max(1, p.r * p.l), c = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); c.addColorStop(0, `rgba(255,${Math.round(90 + 130 * p.l)},${Math.round(70 * p.l)},${.42 * p.l})`); c.addColorStop(1, 'rgba(255,60,0,0)');
                g.fillStyle = c; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
            });
            my.raf = requestAnimationFrame(draw);
        };
        draw();
        crackle(my);
        K.fireTime(30);
    };
    K.fireTime = (m) => { if (!F) return; F.end = m ? Date.now() + m * 6e4 : 0; F.el.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', +b.dataset.m === m)); buzz(8); };
    function crackle(my) {
        try {
            const A = new (window.AudioContext || window.webkitAudioContext)(), len = A.sampleRate * 4, buf = A.createBuffer(1, len, A.sampleRate), d = buf.getChannelData(0);
            let b = 0; for (let i = 0; i < len; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3; }
            const n = A.createBufferSource(), f = A.createBiquadFilter(), v = A.createGain(); n.buffer = buf; n.loop = true; f.type = 'lowpass'; f.frequency.value = 480; v.gain.value = .16;
            n.connect(f).connect(v).connect(A.destination); n.start();
            my.audio = A;
            const pop = () => {
                if (F !== my) return;
                const s = A.createBufferSource(), sb = A.createBuffer(1, 1400, A.sampleRate), sd = sb.getChannelData(0), k = A.createGain(), hp = A.createBiquadFilter();
                for (let i = 0; i < 1400; i++) sd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (60 + Math.random() * 120));
                hp.type = 'bandpass'; hp.frequency.value = 900 + Math.random() * 2600; k.gain.value = .08 + Math.random() * .3; s.buffer = sb; s.connect(hp).connect(k).connect(A.destination); s.start();
                my.pop = setTimeout(pop, 60 + Math.random() * Math.random() * 900);
            };
            pop();
        } catch (e) { console.warn('Ateş sesi açılamadı:', e); }
    }
    function stopFire() { if (!F) return; const f = F; F = null; cancelAnimationFrame(f.raf); clearTimeout(f.pop); if (f.audio) f.audio.close().catch(() => { }); f.el.remove(); }
    K.fireOff = stopFire;

    // SOS ışığı: · · · — — — · · ·
    let sosEl = null, sosT = null;
    K.sos = () => {
        stopSos();
        sosEl = document.createElement('button');
        sosEl.className = 'kmp-soslight'; sosEl.setAttribute('aria-label', 'SOS ışığını kapat'); sosEl.innerHTML = '<span>Kapatmak için dokun</span>'; sosEl.onclick = stopSos;
        root().appendChild(sosEl);
        const seq = [1, 1, 1, 3, 3, 3, 1, 1, 1]; let i = 0;
        const step = () => { if (!sosEl) return; if (i === seq.length) { i = 0; sosT = setTimeout(step, 1600); return; } sosEl.classList.add('on'); sosT = setTimeout(() => { if (!sosEl) return; sosEl.classList.remove('on'); i++; sosT = setTimeout(step, 230); }, seq[i] * 230); };
        step();
    };
    function stopSos() { clearTimeout(sosT); if (sosEl) sosEl.remove(); sosEl = null; }

    // Yarıda kalan keşif (uygulama kapandıysa) kaldığı yerden sürer; 12 saatten eskiyse yalnız kaydı bekler
    document.addEventListener('DOMContentLoaded', () => { const l = get('camp_live', null); if (l && Array.isArray(l.pts)) { T = l; if (Date.now() - (l.saved || 0) < 12 * 36e5) listen(); } });
    const base = window.openCampBook;
    window.openCampBook = () => { base(); placeWeather(); };
})();
