// Olympus — bitmiş aktivite: 3B rota, üstünden uçuş, harita ile birlikte kayan grafikler, en iyi bölümler, görsel ve GPX paylaşımı.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS, I = (n, c) => O2.icon(n, c), esc = (v) => escapeHTML(v), $ = (id) => document.getElementById(id);
    const PRE = 'olympus_track_', MAX = 60, clock = (s) => O2.runClock(s);

    // ---------- Ayrıntılı iz: sütunlar hâlinde farklar (500 nokta ≈ 14 KB). Buluta yedeklenir, en yeni 60 aktivite saklanır ----------
    const COLS = [['t', 1], ['m', 1], ['v', 100], ['h', 1], ['hr', 1], ['cad', 1], ['lat', 1e5], ['lon', 1e5]];
    O2.saveTrackDetail = (id, series) => {
        const l = series.filter(s => s.lat || s.lon), n = Math.max(1, Math.ceil(l.length / 500)), pts = l.filter((_, i) => i % n === 0 || i === l.length - 1);
        if (pts.length < 2) return;
        const out = COLS.map(([k, f]) => { let last = 0; return pts.map(p => { const v = p[k] === null || p[k] === undefined ? last : Math.round(p[k] * f), d = v - last; last = v; return d; }); });
        const old = Object.keys(localStorage).filter(k => k.startsWith(PRE)).sort();
        old.slice(0, Math.max(0, old.length - MAX + 1)).forEach(k => localStorage.removeItem(k));
        try { localStorage.setItem(PRE + id, JSON.stringify({ v: 1, h: pts.some(p => p.h !== null), c: out })); } catch (e) { console.warn('Ayrıntılı iz saklanamadı:', e.message); }
    };
    O2.trackDetail = (id) => {
        let d;
        try { d = JSON.parse(localStorage.getItem(PRE + id)); } catch (e) { }
        if (!d || d.v !== 1) return null;
        const cols = d.c.map((c, i) => { let v = 0; return c.map(x => (v += x) / COLS[i][1]); });
        return cols[0].map((_, i) => { const p = {}; COLS.forEach(([k], j) => { p[k] = cols[j][i]; }); if (!d.h) p.h = null; return p; });
    };

    // Kaydın içindeki en hızlı 400 m, 1 km, 5 km, 10 km (sn)
    O2.bestEfforts = (series) => {
        const l = [{ t: 0, m: 0 }, ...series], out = {};
        [400, 1000, 5000, 10000, 21097].forEach(d => {
            let best = Infinity;
            for (let i = 0, j = 0; j < l.length; j++) {
                while (l[j].m - l[i + 1 < l.length ? i + 1 : i].m >= d && i + 1 < j) i++;
                const run = l[j].m - l[i].m;
                if (run >= d) best = Math.min(best, (l[j].t - l[i].t) * d / run);
            }
            if (isFinite(best) && best > 0) out[d] = Math.round(best);
        });
        return out;
    };

    // Küçük rota çizgisi (listeler ve seans özeti)
    O2.routeSVG = (route, size = 44, w = 0) => {
        if (!route || route.length < 2) return '';
        const W = w || size, k = Math.cos(route[0][0] * Math.PI / 180), xs = route.map(p => p[1] * k), ys = route.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = size * .14, s = Math.min((W - pad * 2) / Math.max(x1 - x0, .0003), (size - pad * 2) / Math.max(y1 - y0, .0003)), n = Math.max(1, Math.ceil(route.length / 80));
        const p = route.filter((_, i) => i % n === 0 || i === route.length - 1).map(q => `${(W / 2 + (q[1] * k - (x0 + x1) / 2) * s).toFixed(1)},${(size / 2 - (q[0] - (y0 + y1) / 2) * s).toFixed(1)}`);
        const e = p[p.length - 1].split(',');
        return `<svg class="rn-mini" width="${W}" height="${size}" viewBox="0 0 ${W} ${size}" aria-hidden="true"><polyline points="${p.join(' ')}" fill="none" stroke="#ff6a3c" stroke-opacity=".28" stroke-width="${size > 100 ? 11 : 6}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${p.join(' ')}" fill="none" stroke="#ffb84d" stroke-width="${size > 100 ? 4 : 2.4}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${e[0]}" cy="${e[1]}" r="${size > 100 ? 5 : 3}" fill="#fff"/></svg>`;
    };

    // ==========================================
    // 🛰️ EKRAN
    // ==========================================
    let A = null, map = null;
    const layer = () => $('o2-activity') || $('oly2-screen').appendChild(Object.assign(document.createElement('div'), { id: 'o2-activity', className: 'rn act hidden' }));
    O2.isActivityOpen = () => !!A;
    // Eski kayıtlarda yalnız rota ve kilometre bölümleri var: noktalar mesafeye göre zamana yayılır
    function rebuild(s) {
        const d = O2.trackDetail(s.id);
        if (d) return { pts: d, fine: true };
        const k = Math.PI / 180, r = s.route, len = [0];
        for (let i = 1; i < r.length; i++) len.push(len[i - 1] + Math.hypot((r[i][1] - r[i - 1][1]) * Math.cos(r[i][0] * k), r[i][0] - r[i - 1][0]) * 111195);
        const total = len[len.length - 1] || 1, real = s.distanceKm * 1000, avg = real / Math.max(1, s.durationSec), laps = s.splits || [], sum = [0];
        laps.forEach(x => sum.push(sum[sum.length - 1] + x));
        const time = (m) => { const i = Math.floor(m / 1000); return i < laps.length ? sum[i] + laps[i] * (m / 1000 - i) : sum[laps.length] + (m - laps.length * 1000) / Math.max(1, real - laps.length * 1000) * Math.max(0, s.durationSec - sum[laps.length]); };
        return { pts: r.map((p, i) => { const m = len[i] / total * real, n = Math.floor(m / 1000); return { t: time(m), m, v: n < laps.length ? 1000 / laps[n] : avg, h: null, hr: -1, cad: -1, lat: p[0], lon: p[1] }; }), fine: false };
    }
    const NAME = { run: 'koşusu', walk: 'yürüyüşü', ride: 'bisiklet turu' };
    const title = (s) => { const h = new Date(s.startedAt).getHours(); return `${h < 5 ? 'Gece' : h < 11 ? 'Sabah' : h < 16 ? 'Öğle' : h < 21 ? 'Akşam' : 'Gece'} ${NAME[s.kind] || NAME.run}`; };

    O2.activityOpen = async (id, fresh) => {
        const s = O2.sessions().find(x => x.id === id);
        if (!s || !s.route || s.route.length < 2) return O2.sessionSheet(id);
        O2.closeSheet(true);
        if (map) { map.destroy(); map = null; }
        const { pts, fine } = rebuild(s), kind = O2.RUN_KINDS[s.kind] ? s.kind : 'run', moving = s.movingSec || s.durationSec, avg = s.distanceKm * 1000 / Math.max(1, moving);
        const me = A = { s, pts, kind, avg, fine, line: pts.map(p => [p.lat, p.lon, p.v]), metric: 'v', flying: false };
        const el = layer();
        el.classList.remove('hidden');
        if (O2.markLayer) O2.markLayer();
        const cell = (v, u, l) => `<div><b>${v}<small>${u}</small></b><span>${l}</span></div>`, laps = s.splits || [], quick = Math.min(...laps);
        const marks = records(s);
        el.innerHTML = `
            <div class="rn-map" id="rn-amap"></div><div class="rn-veil"></div>
            <header class="rn-top"><button class="rn-round" onclick="O2.activityClose()" aria-label="Kapat">${I('close')}</button><div class="rn-sig" id="rn-aread" role="status"></div><button class="rn-round" onclick="O2.activityMenu()" aria-label="Paylaş ve dışa aktar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8 7.5 12 3.5l4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg></button></header>
            <div class="rn-scroll"><div class="rn-gap act"><button class="rn-fly" id="rn-fly" onclick="O2.activityFly()">${I('play')}<span>Rotanın üstünden uç</span></button></div>
                <section class="rn-card act">
                    <h2>${esc(title(s))}</h2><p class="rn-date">${new Date(s.startedAt).toLocaleString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}${s.src === 'strava' ? ' · Strava\'dan' : ''}</p>
                    <div class="rn-main"><div class="rn-dist"><strong>${O2.fmtNum(s.distanceKm, 2)}</strong><span>km</span></div><div class="rn-time"><strong>${clock(s.durationSec)}</strong><span>süre</span></div></div>
                    <div class="rn-met wide">${cell(O2.runRate(avg, kind), O2.runUnit(kind), 'ortalama')}${cell(O2.fmtNum(s.kcal), '', 'kalori')}${cell(s.climb !== undefined ? Math.round(s.climb) : '–', s.climb !== undefined ? 'm' : '', 'tırmanış')}${s.hr ? cell(s.hr, '', 'ortalama nabız') + cell(s.hrMax, '', 'en yüksek') : ''}${s.cad && kind !== 'ride' ? cell(s.cad, '', 'adım/dk') : ''}${s.steps ? cell(O2.fmtNum(s.steps), '', 'adım') : ''}</div>
                    ${s.lead !== undefined ? `<div class="rn-note">${s.lead >= 0 ? `Hayaletini ${s.lead} saniye geçtin.` : `Hayaletin ${-s.lead} saniye önde bitirdi.`}</div>` : ''}
                    ${marks.length ? `<div class="rn-marks">${marks.map(([l, v, top]) => `<div class="${top ? 'top' : ''}"><span>${l}</span><b>${v}</b>${top ? '<em>yeni en iyin</em>' : ''}</div>`).join('')}</div>` : ''}
                    <div class="rn-tabs" id="rn-tabs"></div>
                    <div class="rn-plot" id="rn-plot"><canvas></canvas><i id="rn-cur"></i><div class="rn-axis"><span>0 km</span><span>${O2.fmtNum(s.distanceKm / 2, 1)}</span><span>${O2.fmtNum(s.distanceKm, 1)} km</span></div></div>
                    ${laps.length ? `<h4>Kilometreler</h4>${laps.map((x, i) => `<div class="rn-lap"><span>${i + 1}</span><i style="width:${quick / x * 100}%;background:${O2.heat(O2.heatOf(1000 / x, avg))}"></i><b>${kind === 'ride' ? O2.fmtNum(3600 / x, 1) : clock(x)}</b></div>`).join('')}` : ''}
                    <div class="rn-legend"><span>yavaş</span><i></i><span>hızlı</span></div>
                    <button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:20px" onclick="O2.sessionSheet('${esc(s.id)}')">Seans kaydını aç</button>
                </section>
            </div>`;
        tabs(); plot(); scrub();
        read(null);
        if (fresh && typeof confetti === 'function') confetti({ particleCount: 90, spread: 80, origin: { y: .4 }, colors: ['#ff6a3c', '#ffb84d', '#fff4d2'] });
        const mid = pts[Math.floor(pts.length / 2)], m = await O2.map3d($('rn-amap'), { center: [mid.lat, mid.lon], zoom: 13.5, pitch: 40 });
        if (!m) return;
        if (A !== me) { m.destroy(); return; }
        map = m;
        map.setPad(Math.round(innerHeight * .56));
        map.setTrail(me.line, avg);
        map.setMe(me.line[me.line.length - 1]);
        map.fit(me.line, { pitch: 50, ms: 1600 });
    };
    O2.activityClose = () => { A = null; if (map) { map.destroy(); map = null; } const el = layer(); el.classList.add('hidden'); el.innerHTML = ''; };
    const baseBack = O2.back;
    O2.back = () => { if (A && !O2.isSheetOpen()) return O2.activityClose(); baseBack(); };

    // Bu kayıttaki bölümler, kendi geçmişindeki en iyilerle
    function records(s) {
        if (!s.efforts) return [];
        const older = O2.sessions().filter(x => x.id !== s.id && x.efforts && x.kind === s.kind && x.startedAt < s.startedAt), NAME = { 400: '400 m', 1000: '1 km', 5000: '5 km', 10000: '10 km', 21097: 'Yarı maraton' };
        return Object.entries(s.efforts).map(([d, t]) => [NAME[d], clock(t), older.length > 0 && !older.some(x => x.efforts[d] && x.efforts[d] <= t)]);
    }

    // ---------- Grafik ----------
    const VIEWS = { v: ['Tempo', (p) => p.v], h: ['Yükselti', (p) => p.h], hr: ['Nabız', (p) => p.hr > 0 ? p.hr : null], cad: ['Kadans', (p) => p.cad > 0 ? p.cad : null] };
    const has = (k) => A.pts.some(p => VIEWS[k][1](p) !== null) && (k !== 'h' || Math.max(...A.pts.map(p => p.h)) - Math.min(...A.pts.map(p => p.h)) > 1);
    function tabs() { const l = Object.keys(VIEWS).filter(has); $('rn-tabs').innerHTML = l.length < 2 ? `<b>${VIEWS.v[0]}</b>` : l.map(k => `<button class="${k === A.metric ? 'on' : ''}" aria-pressed="${k === A.metric}" onclick="O2.activityMetric('${k}')">${VIEWS[k][0]}</button>`).join(''); }
    O2.activityMetric = (k) => { A.metric = k; O2.haptic(6); tabs(); plot(); };
    function plot() {
        const c = $('rn-plot').querySelector('canvas'), w = c.clientWidth, h = c.clientHeight, d = Math.min(3, devicePixelRatio || 1), g = c.getContext('2d'), f = VIEWS[A.metric][1], total = A.pts[A.pts.length - 1].m || 1;
        c.width = w * d; c.height = h * d; g.scale(d, d);
        // Tempo gürültüsünü yumuşat
        const raw = A.pts.map(f), k = A.metric === 'v' ? 3 : 1, val = raw.map((_, i) => { const s = raw.slice(Math.max(0, i - k), i + k + 1).filter(x => x !== null); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : null; }), good = val.filter(x => x !== null);
        const lo = A.metric === 'v' ? Math.min(...good) * .8 : Math.min(...good) - Math.max(2, (Math.max(...good) - Math.min(...good)) * .25), hi = Math.max(...good, lo + 1), X = (i) => A.pts[i].m / total * w, Y = (v) => h - 6 - (v - lo) / (hi - lo) * (h - 26);
        A.plot = { val, X, Y, w };
        const paint = (i) => A.metric === 'v' ? O2.heat(O2.heatOf(val[i], A.avg)) : A.metric === 'hr' ? O2.heat(O2.pulseZone(val[i])[1]) : A.metric === 'h' ? '#8fb4ff' : '#ffb84d';
        for (let i = 1; i < val.length; i++) {
            if (val[i] === null || val[i - 1] === null) continue;
            const x0 = X(i - 1), x1 = X(i) + .6, col = paint(i), grad = g.createLinearGradient(0, Y(Math.max(val[i], val[i - 1])), 0, h);
            grad.addColorStop(0, col); grad.addColorStop(1, 'rgba(8,10,16,0)');
            g.globalAlpha = .42; g.fillStyle = grad; g.beginPath(); g.moveTo(x0, Y(val[i - 1])); g.lineTo(x1, Y(val[i])); g.lineTo(x1, h); g.lineTo(x0, h); g.fill();
            g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, Y(val[i - 1])); g.lineTo(x1, Y(val[i])); g.stroke();
        }
        const avg = A.metric === 'v' ? A.avg : good.reduce((a, b) => a + b, 0) / good.length;
        if (avg >= lo && avg <= hi) { g.setLineDash([5, 5]); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, Y(avg)); g.lineTo(w, Y(avg)); g.stroke(); g.setLineDash([]); }
    }
    const show = (i) => { const p = A.pts[i], v = A.plot.val[i]; return `${O2.fmtNum(p.m / 1000, 2)} km · ${A.metric === 'v' ? `${O2.runRate(v, A.kind)} ${O2.runUnit(A.kind)}` : A.metric === 'h' ? `${Math.round(v)} m` : A.metric === 'hr' ? `${Math.round(v)} nabız` : `${Math.round(v)} adım/dk`}`; };
    function read(i) { const el = $('rn-aread'); if (!el) return; el.textContent = i === null ? '' : show(i); el.classList.toggle('on', i !== null); const c = $('rn-cur'); if (c) { c.hidden = i === null; if (i !== null) c.style.left = `${A.plot.X(i)}px`; } }
    const near = (m) => { let a = 0, b = A.pts.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (A.pts[c].m < m) a = c; else b = c; } return b; };
    function scrub() {
        const el = $('rn-plot');
        const go = (e) => { const r = el.getBoundingClientRect(), i = near(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * A.pts[A.pts.length - 1].m); if (i !== A.at) { A.at = i; read(i); if (map) map.setMe([A.pts[i].lat, A.pts[i].lon]); } };
        el.addEventListener('pointerdown', (e) => { stopFly(); el.setPointerCapture(e.pointerId); go(e); });
        el.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') go(e); });
    }

    // ---------- Uçuş ----------
    const stopFly = () => { if (!A || !A.flying) return; A.flying = false; if (map) map.stopFly(); layer().classList.remove('fly'); const b = $('rn-fly'); if (b) b.innerHTML = `${I('play')}<span>Rotanın üstünden uç</span>`; };
    O2.activityFly = async () => {
        if (!A || !map) return;
        if (map.flat) { O2.toast('3B uçuş için internet gerekiyor', 'run'); return; }
        if (A.flying) { stopFly(); map.setTrail(A.line, A.avg); map.fit(A.line, { pitch: 50 }); return; }
        const me = A, total = A.pts[A.pts.length - 1].m;
        A.flying = true;
        layer().querySelector('.rn-scroll').scrollTo({ top: 0, behavior: 'smooth' });
        layer().classList.add('fly');
        $('rn-fly').innerHTML = `${I('pause')}<span>Durdur</span>`;
        // Aralıklı noktaları eşit mesafeye yay: uçuş hızı sabit olsun
        const n = Math.min(400, Math.max(60, Math.round(total / 12))), even = Array.from({ length: n + 1 }, (_, i) => { const m = total * i / n, j = near(m), a = me.pts[Math.max(0, j - 1)], b = me.pts[j], k = Math.max(0, Math.min(1, (m - a.m) / Math.max(1, b.m - a.m))); return [a.lat + (b.lat - a.lat) * k, a.lon + (b.lon - a.lon) * k, b.v]; });
        await map.fly(even, me.avg, { ms: Math.min(32000, 9000 + total * 2.2), tick: (x) => { if (A === me && me.flying) read(near(total * x)); } });
        if (A === me && me.flying) { me.flying = false; stopFlyDone(); }
    };
    function stopFlyDone() { layer().classList.remove('fly'); const b = $('rn-fly'); if (b) b.innerHTML = `${I('play')}<span>Yeniden izle</span>`; if (map) map.setTrail(A.line, A.avg); }

    // ---------- Paylaş ----------
    O2.activityMenu = () => { stopFly(); O2.sheet('Paylaş', `<button class="o2-btn o2-btn-gold o2-btn-block" id="rn-share" onclick="O2.activityShare()">Haritalı görsel</button><button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:8px" onclick="O2.activityGpx()">GPX dosyası</button><p style="margin:16px 2px 0;font-size:14px;line-height:1.55;color:var(--o2-text-2)">Görselde rotan açıkça görünür. Evinin önünden başladıysan herkese açık paylaşmadan önce bunu düşün.</p>`); };
    async function send(blob, name) {
        const N = O2.isIOSApp && O2.isIOSApp() && window.Capacitor.Plugins.OlympusNative;
        if (N && N.shareFile) { const data = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob); }); await N.shareFile({ data, name }); return; }
        const f = new File([blob], name, { type: blob.type });
        if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    }
    O2.activityShare = async () => {
        const b = $('rn-share'), me = A;
        if (!me) return;
        b.disabled = true; b.textContent = 'Hazırlanıyor…';
        const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'), s = me.s;
        c.width = W; c.height = H;
        g.fillStyle = '#070a11'; g.fillRect(0, 0, W, H);
        // Görsel oranında, ekran dışında ayrı bir harita çizilir
        const el = Object.assign(document.createElement('div'), { className: 'rn-shot' });
        document.body.appendChild(el);
        let shot = null;
        try {
            const mid = me.pts[Math.floor(me.pts.length / 2)];
            shot = await O2.map3d(el, { center: [mid.lat, mid.lon], zoom: 13, pitch: 45, touch: false });
            shot.setPad(150); shot.setTrail(me.line, me.avg); shot.setMe(me.line[me.line.length - 1]);
            shot.fit(me.line, { pitch: 45, ms: 0, top: 60 });
            await new Promise(ok => setTimeout(ok, 400));
            await shot.idle(9000);
            const src = shot.canvas(), k = Math.max(W / src.width, H / src.height);
            g.drawImage(src, (W - src.width * k) / 2, (H - src.height * k) / 2, src.width * k, src.height * k);
        } catch (e) { console.warn('Paylaşım haritası:', e.message); } finally { if (shot) shot.destroy(); el.remove(); }
        const fade = g.createLinearGradient(0, H * .52, 0, H); fade.addColorStop(0, 'rgba(7,10,17,0)'); fade.addColorStop(.55, 'rgba(7,10,17,.92)'); fade.addColorStop(1, '#070a11');
        g.fillStyle = fade; g.fillRect(0, H * .5, W, H * .5);
        try { await document.fonts.load('800 60px Manrope'); } catch (e) { }
        const text = (t, x, y, size, col = '#fff', w = 800, a = 'left') => { g.font = `${w} ${size}px Manrope, Montserrat, sans-serif`; g.fillStyle = col; g.textAlign = a; if ('letterSpacing' in g) g.letterSpacing = size > 60 ? `${-size * .04}px` : '0px'; g.fillText(t, x, y); const m = g.measureText(t).width; return m; };
        const w = text(O2.fmtNum(s.distanceKm, 2), 64, H - 214, 190); text('km', 64 + w + 18, H - 214, 54, '#a9b3c9', 700);
        [[clock(s.durationSec), 'süre'], [`${O2.runRate(me.avg, me.kind)} ${O2.runUnit(me.kind)}`, 'ortalama'], s.climb ? [`${Math.round(s.climb)} m`, 'tırmanış'] : [`${O2.fmtNum(s.kcal)}`, 'kalori']].forEach(([v, l], i) => { text(v, 64 + i * 330, H - 116, 54); text(l, 64 + i * 330, H - 72, 30, '#a9b3c9', 600); });
        text('Olympus', 64, 100, 38); text(new Date(s.startedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), W - 64, 100, 32, '#a9b3c9', 600, 'right');
        text('© OpenStreetMap, OpenMapTiles, OpenFreeMap', W - 64, H - 26, 20, 'rgba(169,179,201,.7)', 500, 'right');
        const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92));
        if ($('rn-share')) { b.disabled = false; b.textContent = 'Haritalı görsel'; }
        await send(blob, `olympus-${s.dayKey}.jpg`).catch(() => O2.toast('Paylaşım açılamadı', 'bolt'));
    };
    O2.activityGpx = () => {
        if (!A) return;
        const s = A.s, xml = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Olympus Training" xmlns="http://www.topografix.com/GPX/1/1" xmlns:x="http://www.garmin.com/xmlschemas/TrackPointExtension/v1"><trk><name>${esc(title(s))}</name><type>${{ run: 'running', walk: 'walking', ride: 'cycling' }[A.kind]}</type><trkseg>${A.pts.map(p => `<trkpt lat="${p.lat}" lon="${p.lon}">${p.h !== null ? `<ele>${Math.round(p.h)}</ele>` : ''}<time>${new Date(s.startedAt + p.t * 1000).toISOString()}</time>${p.hr > 0 ? `<extensions><x:TrackPointExtension><x:hr>${Math.round(p.hr)}</x:hr></x:TrackPointExtension></extensions>` : ''}</trkpt>`).join('')}</trkseg></trk></gpx>`;
        send(new Blob([xml], { type: 'application/gpx+xml' }), `olympus-${s.dayKey}.gpx`);
    };
})();
