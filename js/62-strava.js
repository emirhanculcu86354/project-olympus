// Olympus — Strava geçmişini dosyadan alma. Strava'nın otomatik bağlantısı (API) Haziran 2026'dan beri ücretli abonelik istiyor;
// dosya yolu abonelik istemez. Okunanlar: activities.csv (toplu dışa aktarma), GPX, TCX ve bunların .gz hâli.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS, esc = (v) => escapeHTML(v), I = (n) => O2.icon(n);
    const kg = () => parseFloat((LS.get('olympus_profile', {}) || {}).w) || 75;
    const KIND = (t) => /ride|bike|cycl|sürüş|bisiklet/i.test(t) ? 'ride' : /walk|hike|yürüy|doğa/i.test(t) ? 'walk' : /run|koşu/i.test(t) ? 'run' : null;
    const LABEL = { run: 'Koşu', walk: 'Yürüyüş', ride: 'Bisiklet' }, KCAL = { run: 1, walk: .5, ride: .3 }, MUS = { run: ['quads', 'hamstrings', 'calves'], walk: [], ride: ['quads'] };
    const dist = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.hypot(x, y) * 6371000; };
    const session = ({ start, sec, m, kind, title, route = [], splits = [], kcal }) => ({
        id: 'strava_' + Math.round(start / 1000), src: 'strava', type: 'cardio', kind, title: String(title || LABEL[kind]).slice(0, 80), dayKey: O2.dayKey(new Date(start + sec * 1000)), startedAt: start, endedAt: start + sec * 1000,
        durationSec: Math.round(sec), distanceKm: +(m / 1000).toFixed(3), paceSec: m ? Math.round(sec / (m / 1000)) : null, splits, route, kcal: Math.round(kcal || m / 1000 * kg() * KCAL[kind]), volume: 0, setCount: 0, muscles: MUS[kind], prs: [], exercises: []
    });

    // ---------- CSV ----------
    function rows(text) {
        const out = []; let row = [], cell = '', q = false;
        const sep = (text.slice(0, text.indexOf('\n')).match(/;/g) || []).length > (text.slice(0, text.indexOf('\n')).match(/,/g) || []).length ? ';' : ',';
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
            else if (c === '"') q = true;
            else if (c === sep) { row.push(cell); cell = ''; }
            else if (c === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
            else cell += c;
        }
        if (cell || row.length) { row.push(cell); out.push(row); }
        return out;
    }
    const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11, oca: 0, şub: 1, nis: 3, haz: 5, tem: 6, ağu: 7, eyl: 8, eki: 9, kas: 10, ara: 11 };
    // "Dec 26, 2026, 5:12:33 AM" ya da "26 Ara 2026 05:12:33"; Strava saatleri UTC yazar
    function when(t) {
        const m = String(t).match(/([A-Za-zÇĞİÖŞÜçğıöşü]{3})[a-zçğıöşü.]*\s+(\d{1,2}),?\s+(\d{4})/) || null, n = m ? null : String(t).match(/(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3})[a-zçğıöşü.]*,?\s+(\d{4})/), h = String(t).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM|ÖÖ|ÖS)?/i);
        if (!m && !n) { const d = Date.parse(t); return Number.isNaN(d) ? null : d; }
        const mon = MON[(m ? m[1] : n[2]).toLocaleLowerCase('tr').replace('i̇', 'i').slice(0, 3)] ?? MON[(m ? m[1] : n[2]).toLowerCase().slice(0, 3)], day = +(m ? m[2] : n[1]), year = +(m || n)[3];
        if (mon === undefined || !h) return null;
        let hour = +h[1]; if (h[4]) { const pm = /PM|ÖS/i.test(h[4]); hour = hour % 12 + (pm ? 12 : 0); }
        return Date.UTC(year, mon, day, hour, +h[2], +(h[3] || 0));
    }
    const num = (t) => { const x = String(t || '').trim(); return parseFloat(/,\d+$/.test(x) && !/\.\d+$/.test(x) ? x.replace(/\./g, '').replace(',', '.') : x.replace(/,/g, '')) || 0; };
    // Saniye tam sayıdır: "1.500" ve "1,500" bin beş yüz demektir
    const whole = (t) => { const x = String(t || '').trim(); return /^\d{1,3}([.,]\d{3})+$/.test(x) ? +x.replace(/[.,]/g, '') : num(x); };
    function csv(text) {
        const [head, ...list] = rows(text.replace(/^\ufeff/, ''));
        const find = (re, last) => { const i = head.map((h, k) => re.test(h.trim()) ? k : -1).filter(k => k >= 0); return i.length ? i[last ? i.length - 1 : 0] : -1; };
        const at = { date: find(/^(activity date|(aktivite|etkinlik) tarihi)$/i), name: find(/^(activity name|(aktivite|etkinlik) adı)$/i), type: find(/^(activity type|(aktivite|etkinlik) (türü|tipi))$/i), el: find(/^(elapsed time|geçen süre|toplam süre)$/i), mv: find(/^(moving time|hareket süresi)$/i), d: find(/^(distance|mesafe)$/i, true), d1: find(/^(distance|mesafe)$/i), cal: find(/^(calories|kaloriler?)$/i) };
        if (at.date < 0) Object.assign(at, { date: 1, name: 2, type: 3, el: at.el < 0 ? 5 : at.el, d1: at.d1 < 0 ? 6 : at.d1 });
        return list.filter(r => r.length > 5).map(r => {
            const start = when(r[at.date]), kind = KIND(r[at.type] || ''), sec = whole(at.mv >= 0 ? r[at.mv] : 0) || whole(r[at.el]);
            // İlk mesafe sütunu km, ikincisi metredir
            const m = at.d !== at.d1 && at.d >= 0 ? num(r[at.d]) : num(r[at.d1]) * 1000;
            return start && kind && sec > 0 && m > 0 ? session({ start, sec, m, kind, title: r[at.name], kcal: at.cal >= 0 ? num(r[at.cal]) : 0 }) : null;
        });
    }

    // ---------- GPX / TCX ----------
    function track(text) {
        const x = new DOMParser().parseFromString(text, 'text/xml');
        if (x.querySelector('parsererror')) return [null];
        const tcx = !!x.getElementsByTagName('TrainingCenterDatabase').length, tag = (e, n) => { const l = e.getElementsByTagName(n)[0]; return l ? l.textContent.trim() : ''; };
        const pts = [...x.getElementsByTagName(tcx ? 'Trackpoint' : 'trkpt')].map(p => ({ t: Date.parse(tag(p, tcx ? 'Time' : 'time')), p: tcx ? [+tag(p, 'LatitudeDegrees'), +tag(p, 'LongitudeDegrees')] : [+p.getAttribute('lat'), +p.getAttribute('lon')] })).filter(p => p.t && p.p[0] && p.p[1]);
        if (pts.length < 2) return [null];
        let m = 0, move = 0; const splits = [];
        for (let i = 1; i < pts.length; i++) {
            const d = dist(pts[i - 1].p, pts[i].p), dt = (pts[i].t - pts[i - 1].t) / 1000;
            if (dt <= 0) continue;
            const before = m; m += d;
            if (d / dt > .5 && dt < 60) move += dt;
            if (Math.floor(m / 1000) > Math.floor(before / 1000)) splits.push(Math.round(move - splits.reduce((a, b) => a + b, 0)));
        }
        const act = x.getElementsByTagName(tcx ? 'Activity' : 'trk')[0], speed = m / Math.max(1, move);
        const kind = KIND(tcx ? act && act.getAttribute('Sport') || '' : tag(act || x, 'type')) || (speed > 5.5 ? 'ride' : speed > 2 ? 'run' : 'walk'), step = Math.max(1, Math.ceil(pts.length / 150));
        return [session({ start: pts[0].t, sec: move, m, kind, title: tcx ? '' : tag(act || x, 'name'), splits: kind === 'ride' ? [] : splits, route: pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map(q => q.p.map(v => +v.toFixed(5))) })];
    }
    async function read(file) {
        let blob = file, name = file.name.toLowerCase();
        if (name.endsWith('.gz')) { if (typeof DecompressionStream === 'undefined') throw new Error('gz'); blob = await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).blob(); name = name.slice(0, -3); }
        if (/\.(zip|fit)$/.test(name)) throw new Error(name.split('.').pop());
        const text = await blob.text();
        return /\.csv$/.test(name) ? csv(text) : track(text);
    }
    // Aynı koşu: başlangıcı 3 dakikadan, mesafesi yüzde 10'dan yakın (Olympus'la da kaydedilmiş olabilir)
    const same = (a, b) => a.type === 'cardio' && b.type === 'cardio' && Math.abs(a.startedAt - b.startedAt) < 18e4 && Math.abs((a.distanceKm || 0) - (b.distanceKm || 0)) <= Math.max(.1, (b.distanceKm || 0) * .1);
    O2.stravaImport = async (files) => {
        const got = [], bad = [];
        for (const f of files) { try { const r = await read(f); got.push(...r.filter(Boolean)); if (!r.some(Boolean)) bad.push(f.name); } catch (e) { bad.push(f.name + (e.message === 'zip' ? ' (önce zip\'i aç)' : e.message === 'fit' ? ' (FIT okunamıyor, GPX seç)' : '')); } }
        const list = O2.sessions(), add = [];
        got.forEach(s => { const i = list.findIndex(x => same(x, s)); if (i >= 0) { if (!(list[i].route || []).length && s.route.length) list[i] = { ...list[i], route: s.route, splits: s.splits }; return; } if (!add.some(x => same(x, s))) add.push(s); });
        O2.saveSessions([...list, ...add].sort((a, b) => (a.endedAt || 0) - (b.endedAt || 0)));
        if (add.length && O2.cloudSave) O2.cloudSave();
        O2.render();
        O2.sheet('Strava', `<div class="o2-card o2-card-glow"><div class="o2-coach"><div class="o2-coach-orb">${I(add.length ? 'check' : 'run')}</div><div style="flex:1"><h4>${add.length ? `${add.length} aktivite eklendi` : 'Yeni aktivite yok'}</h4><p>${add.length ? `Toplam ${O2.fmtNum(add.reduce((a, s) => a + s.distanceKm, 0), 1)} km antrenman geçmişinde.` : got.length ? 'Seçtiklerin zaten kayıtlıydı.' : 'Dosyada okunabilen koşu, yürüyüş ya da bisiklet bulunamadı.'}${got.length - add.length > 0 && add.length ? ` ${got.length - add.length} tanesi zaten vardı.` : ''}</p></div></div></div>
            ${bad.length ? `<p class="o2-mv-src">Okunamayan: ${bad.slice(0, 5).map(esc).join(', ')}${bad.length > 5 ? ` ve ${bad.length - 5} dosya daha` : ''}</p>` : ''}
            <button class="o2-btn o2-btn-gold o2-btn-block" style="margin-top:14px" onclick="O2.closeSheet()">Tamam</button>`);
        return { add: add.length, got: got.length, bad };
    };
    O2.stravaSheet = () => {
        const n = O2.sessions().filter(s => s.src === 'strava').length, step = (i, t, d) => `<div class="o2-row"><div class="o2-row-idx">${i}</div><div class="o2-row-main"><h5 style="white-space:normal">${t}</h5><p style="white-space:normal">${d}</p></div></div>`;
        O2.sheet('Strava geçmişini al', `
            <p style="margin:0 2px;font-size:14.5px;line-height:1.6;color:var(--o2-text-2)">Koşu, yürüyüş ve bisiklet kayıtların Olympus'un antrenman geçmişine eklenir. Aynı koşu iki kez yazılmaz.${n ? ` Şu an <b>${n}</b> Strava kaydın var.` : ''}</p>
            <div class="o2-section-head"><h3>Bütün geçmiş</h3></div>
            <div class="o2-card" style="padding:4px 16px"><div class="o2-list">
                ${step(1, 'Strava\'dan verini iste', 'Tarayıcıda strava.com → Ayarlar → Hesabım → "Hesabını indir ya da sil" → Başla → 2. adımdaki "Arşivini iste". <b>3. adımdaki hesap silme düğmesine dokunma.</b>')}
                ${step(2, 'E-postadaki zip dosyasını aç', 'Birkaç saat sürebilir. iPhone\'da Dosyalar uygulamasında zip\'e dokununca açılır.')}
                ${step(3, 'activities.csv dosyasını seç', 'Bütün aktivitelerin tek dosyada. Rota çizimi de istersen "activities" klasöründeki GPX dosyalarını seç.')}
            </div></div>
            <p class="o2-mv-src">Tek koşu için: strava.com'da aktiviteyi aç → ⋯ → GPX'i dışa aktar.</p>
            <label class="o2-btn o2-btn-gold o2-btn-block" style="cursor:pointer">Dosya seç<input type="file" multiple hidden onchange="this.files.length && O2.stravaImport([...this.files])"></label>`);
    };
})();
