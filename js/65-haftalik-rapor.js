// Olympus — Haftalık rapor: haftayı dört sayfaya çizer, tam ekran gösterir, PDF olarak paylaşır, e-postayla yollar.
// Sayfalar telefon oranında çizilir (1080×1920); PDF aynı sayfaların görüntüsüdür.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS, I = (n, c) => O2.icon(n, c), esc = (v) => escapeHTML(v), $ = (id) => document.getElementById(id);
    const W = 1080, H = 1920, PAD = 76, IN = W - PAD * 2;
    const INK = '#f5f5f7', SOFT = '#a9a9b4', LINE = '#26262c', CARD = '#121216', GOLD = '#d9b45c', GOOD = '#3ddc97', WARN = '#ff8f5e';
    const SETS = [10, 20], num = (v, d = 0) => O2.fmtNum(v, d), avg = (l) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
    const short = (d) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

    // ==========================================
    // 📊 VERİ
    // ==========================================
    O2.weekReport = (ago = 1) => {
        const w = O2.weekStats(ago), p = O2.weekStats(ago + 1), today = O2.dayKey(), goals = O2.moveGoals(), target = O2.settings().weeklyTarget;
        const dayOf = (st) => Array.from({ length: 7 }, (_, i) => O2.moveDay(O2.dayKey(O2.addDays(st, i))));
        const days = dayOf(w.start).map(d => ({ ...d, future: d.k > today })), before = dayOf(p.start);
        const muscles = Object.fromEntries(Object.keys(O2.MUSCLES).map(m => [m, 0]));
        w.list.filter(s => s.type !== 'cardio').forEach(s => (s.exercises || []).forEach(e => { const m = e.muscle || O2.muscleOf(e.name); if (m in muscles) muscles[m] += (e.sets || []).length; }));
        const have = (l, k) => l.map(d => d[k]).filter(v => v > 0);
        const weights = LS.list('olympus_history').map(h => ({ d: O2.parseDate(h.date), w: parseFloat(h.weight) })).filter(x => x.d && x.w && x.d < w.end), last = weights[weights.length - 1], ref = weights.filter(x => x.d < w.start).pop();
        const food = days.map(d => O2.foodTotals ? O2.foodTotals(d.k) : { kcal: 0, p: 0 }).filter(t => t.kcal > 0);
        const r = {
            id: O2.dayKey(w.start), ago, live: ago === 0, w, p, target, days, goals, muscles, range: `${short(w.start)} – ${short(O2.addDays(w.end, -1))}`,
            vols: Array.from({ length: 8 }, (_, i) => { const x = O2.weekStats(ago + 7 - i); return { l: x.start.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }), v: x.volume }; }),
            prs: w.list.flatMap(s => (s.prs || [])).slice(-4),
            steps: avg(have(days, 'steps')), steps0: avg(have(before, 'steps')), sleep: avg(have(days, 'sleep')), sleep0: avg(have(before, 'sleep')), kcal: avg(have(days, 'kcal')), min: have(days, 'min').reduce((a, b) => a + b, 0),
            weight: last && last.d >= w.start ? last.w : null, dw: last && ref && last.d >= w.start ? last.w - ref.w : null, protein: food.length >= 3 ? avg(food.map(f => f.p)) : 0,
            delta: p.volume ? Math.round((w.volume - p.volume) / p.volume * 100) : null
        };
        r.empty = !w.sessions && !r.steps && !r.sleep;
        r.trend = p.volume && r.delta >= 5 || w.sessions > p.sessions ? 'Yükseliyorsun' : r.delta !== null && r.delta <= -15 || w.sessions < p.sessions ? 'Tempo düştü' : 'Çizgini korudun';
        return r;
    };

    // Yapay zekâ olmadan da çalışan not: yalnızca kayıtlardaki sayılardan
    function ownNote(r) {
        const good = [], miss = [], next = [], M = O2.MUSCLES, w = r.w, low = Object.entries(r.muscles).filter(([m, v]) => m !== 'core' && v < SETS[0]).sort((a, b) => a[1] - b[1]).map(([m]) => M[m]);
        if (w.sessions >= r.target) good.push(`${r.target} seanslık hedefini tamamladın.`); else if (w.sessions) miss.push(`${w.sessions} seans yaptın, hedefin ${r.target}.`); else miss.push('Bu hafta kayıtlı antrenmanın yok.');
        if (r.delta >= 5) good.push(`Hacmin geçen haftaya göre %${r.delta} arttı.`); else if (r.delta !== null && r.delta <= -10) miss.push(`Hacmin geçen haftaya göre %${-r.delta} azaldı.`);
        if (w.prs) good.push(`${w.prs} kişisel rekor kırdın.`);
        if (r.steps) (r.steps >= r.goals.steps ? good : miss).push(`Günde ortalama ${num(r.steps)} adım attın, hedefin ${num(r.goals.steps)}.`);
        if (r.sleep) (r.sleep >= 7 ? good : miss).push(`Ortalama ${num(r.sleep, 1)} saat uyudun.`); else miss.push('Uyku kaydın yok, toparlanmanı göremiyorum.');
        if (w.sessions && low.length) miss.push(`${low.slice(0, 3).join(', ')} için set sayısı 10'un altında.`);
        if (w.sessions < r.target) next.push(`Seansları haftanın başına yay: en az ${Math.min(r.target, w.sessions + 1)} seans.`); else next.push('Aynı seans sayısını koru, ana hareketlerde bir tekrar ya da 2,5 kg ekle.');
        if (low.length) next.push(`${low[0]} için haftaya 3-4 set ekle.`);
        if (r.sleep && r.sleep < 7) next.push('Yatış saatini 30 dakika öne al.'); else if (r.steps && r.steps < r.goals.steps) next.push(`Günde ${num(Math.min(r.goals.steps, Math.ceil((r.steps + 1000) / 500) * 500))} adımı hedefle.`); else if (!r.sleep) next.push('Her sabah uykunu kaydet.');
        return { ai: false, ozet: `${r.trend}. ${w.sessions} seans, ${num(w.volume / 1000, 1)} ton hacim${w.km ? `, ${num(w.km, 1)} km kardiyo` : ''}.`, iyi: good.slice(0, 4), eksik: miss.slice(0, 4), hedef: next.slice(0, 3) };
    }
    const NOTES = 'oly2_week_notes', facts = (r) => JSON.stringify([r.w.sessions, Math.round(r.w.volume), Math.round(r.steps), Math.round(r.sleep * 10)]);
    const saved = (r) => { const n = (LS.get(NOTES, {}) || {})[r.id]; return n && (!r.live || n.f === facts(r)) ? n : null; };
    let asking = {};
    // Not haftada bir kez istenir ve saklanır; anahtar yoksa kendi notumuz kalır
    async function aiNote(r) {
        if (saved(r)) return saved(r);
        if (!localStorage.getItem('OLY_API_KEY') || r.empty) return null;
        const M = O2.MUSCLES, data = {
            hafta: r.range, bitmemis_hafta: r.live, seans: r.w.sessions, seans_hedefi: r.target, onceki_seans: r.p.sessions, hacim_kg: Math.round(r.w.volume), onceki_hacim_kg: Math.round(r.p.volume), son_8_hafta_hacim_kg: r.vols.map(v => Math.round(v.v)),
            sure_dk: r.w.minutes, kas_basina_set: Object.fromEntries(Object.entries(r.muscles).map(([m, v]) => [M[m], v])), rekorlar: r.prs.map(p => `${p.ex} ${p.w}kg x${p.r}`), kardiyo_km: +r.w.km.toFixed(1),
            ort_adim: Math.round(r.steps) || 'kayıt yok', adim_hedefi: r.goals.steps, ort_uyku_saat: r.sleep ? +r.sleep.toFixed(1) : 'kayıt yok', kilo_kg: r.weight || 'kayıt yok', kilo_degisimi: r.dw === null ? 'bilinmiyor' : +r.dw.toFixed(1), ort_protein_g: Math.round(r.protein) || 'kayıt yok'
        };
        asking[r.id] = asking[r.id] || askGeminiAI(`Sporcunun haftalık verisi: ${JSON.stringify(data)}
Yalnızca bu sayılara dayanarak haftalık koç notu yaz. "kayıt yok" olan alan hakkında yorum üretme, yalnız kaydetmesini öner. Kas başına haftalık 10-20 set normaldir. Sağlık teşhisi koyma. Sade, doğrudan Türkçe, "sen" diye hitap et, emoji ve markdown kullanma.
JSON: {"ozet":"gelişimin hangi yönde olduğunu anlatan 2 cümle","iyi":["en fazla 3 madde"],"eksik":["en fazla 3 madde"],"hedef":["gelecek hafta için 3 ölçülebilir madde"]}. Her madde en fazla 15 kelime.`, { json: true, temperature: .4 })
            .then(t => {
                const j = JSON.parse(String(t).replace(/^[^{]*|[^}]*$/g, '')), list = (x) => (Array.isArray(x) ? x : []).map(String).filter(Boolean).slice(0, 4);
                const n = { ai: true, f: facts(r), ozet: String(j.ozet || '').slice(0, 420), iyi: list(j.iyi), eksik: list(j.eksik), hedef: list(j.hedef) };
                if (!n.ozet || !n.hedef.length) throw new Error('Not eksik geldi');
                const all = LS.get(NOTES, {}) || {};
                all[r.id] = n;
                LS.set(NOTES, Object.fromEntries(Object.entries(all).sort().slice(-16)));
                return n;
            }).catch(e => { console.warn('Haftalık koç notu alınamadı:', e.message || e); return null; }).finally(() => { delete asking[r.id]; });
        return asking[r.id];
    }
    const noteOf = (r) => saved(r) || ownNote(r);

    // ==========================================
    // 🎨 ÇİZİM
    // ==========================================
    let g;
    const font = (size, weight = 700) => { g.font = `${weight} ${size}px Manrope, Montserrat, system-ui, sans-serif`; };
    function text(t, x, y, size, { w = 700, c = INK, a = 'left', max = 0, ls = 0 } = {}) {
        font(size, w);
        if ('letterSpacing' in g) g.letterSpacing = `${ls || (size > 60 ? -size * .035 : 0)}px`;
        if (max) while (g.measureText(t).width > max && size > 20) font(--size, w);
        g.fillStyle = c; g.textAlign = a; g.textBaseline = 'alphabetic'; g.fillText(t, x, y);
        const width = g.measureText(t).width;
        if ('letterSpacing' in g) g.letterSpacing = '0px';
        return width;
    }
    function lines(t, size, w, max) { font(size, w); const out = []; let cur = ''; String(t).split(/\s+/).forEach(word => { const n = cur ? cur + ' ' + word : word; if (cur && g.measureText(n).width > max) { out.push(cur); cur = word; } else cur = n; }); if (cur) out.push(cur); return out; }
    const box = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    const rule = (y, x = PAD, w = IN) => { g.fillStyle = LINE; g.fillRect(x, y, w, 2); };
    const delta = (v, unit = '', d = 0) => v === null || !isFinite(v) || Math.abs(v) < .05 ? '' : `${v > 0 ? '+' : '−'}${num(Math.abs(v), d)}${unit}`;

    function page(n, title, r) {
        const c = document.createElement('canvas');
        c.width = W; c.height = H; g = c.getContext('2d');
        g.fillStyle = '#08080a'; g.fillRect(0, 0, W, H);
        const glow = g.createRadialGradient(W, 0, 0, W, 0, 900); glow.addColorStop(0, 'rgba(217,180,92,.13)'); glow.addColorStop(1, 'rgba(217,180,92,0)');
        g.fillStyle = glow; g.fillRect(0, 0, W, 900);
        // Olympus işareti: zirve
        g.strokeStyle = GOLD; g.lineWidth = 8; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(PAD + 2, 116); g.lineTo(PAD + 26, 72); g.lineTo(PAD + 50, 116); g.stroke();
        text('Olympus Training', PAD + 72, 108, 34, { w: 800 });
        text(r.range, W - PAD, 108, 32, { w: 600, c: SOFT, a: 'right' });
        if (title) text(title, PAD, 236, 76, { w: 800 });
        text(`${n} / 4`, W - PAD, H - 62, 30, { w: 600, c: SOFT, a: 'right' });
        text(new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), PAD, H - 62, 30, { w: 600, c: SOFT });
        return c;
    }
    function tiles(y, list, h = 208) {
        const w = (IN - 24) / 2;
        list.forEach(([label, value, unit, note, tone], i) => {
            const x = PAD + (i % 2) * (w + 24), t = y + Math.floor(i / 2) * (h + 24);
            box(x, t, w, h, 32, CARD);
            text(label, x + 32, t + 58, 32, { w: 600, c: SOFT });
            const vw = text(value, x + 32, t + 130, 66, { w: 800, max: w - 150 });
            text(unit, x + 32 + vw + 12, t + 130, 32, { w: 600, c: SOFT });
            if (note) text(note, x + 32, t + 178, 28, { w: 600, c: tone || SOFT, max: w - 60 });
        });
        return y + Math.ceil(list.length / 2) * (h + 24);
    }
    // Sütun grafik: tek renk; en yüksek ve son değer yazılı, hedef kesik çizgi
    function columns(y, h, data, { goal = 0, f = num, hi = -1 } = {}) {
        const top = Math.max(...data.map(d => d.v), goal, 1) * 1.12, slot = IN / data.length, bw = Math.min(64, slot * .56), base = y + h, best = data.reduce((a, d, i) => d.v > data[a].v ? i : a, 0);
        data.forEach((d, i) => {
            const x = PAD + slot * i + (slot - bw) / 2, bh = d.v > 0 ? Math.max(8, d.v / top * h) : 0;
            if (bh) { g.fillStyle = hi < 0 || i === hi ? GOLD : '#75633a'; g.beginPath(); g.roundRect(x, base - bh, bw, bh, [12, 12, 0, 0]); g.fill(); }
            else if (!d.future) { g.fillStyle = LINE; g.fillRect(x, base - 6, bw, 6); }
            text(d.l, x + bw / 2, base + 46, 28, { w: 600, c: SOFT, a: 'center' });
        });
        rule(base);
        if (goal) {
            const gy = base - goal / top * h;
            g.strokeStyle = SOFT; g.lineWidth = 3; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(PAD, gy); g.lineTo(PAD + IN, gy); g.stroke(); g.setLineDash([]);
        }
        [...new Set([best, hi < 0 ? best : hi])].forEach(i => {
            const v = data[i].v; if (!v) return;
            const s = f(v), cx = PAD + slot * i + slot / 2, by = base - v / top * h - 16;
            font(32, 800); const tw = g.measureText(s).width + 16;
            box(cx - tw / 2, by - 32, tw, 42, 8, '#08080a'); text(s, cx, by, 32, { w: 800, a: 'center' });
        });
        return base + 80;
    }
    const head = (t, note, y) => { text(t, PAD, y, 42, { w: 800 }); if (note) text(note, W - PAD, y, 30, { w: 600, c: SOFT, a: 'right' }); };
    const nothing = (t, y) => { lines(t, 34, 500, IN).forEach((l, i) => text(l, PAD, y + i * 48, 34, { w: 500, c: SOFT })); };

    function cover(r) {
        const c = page(1, '', r), w = r.w;
        text(r.live ? 'Bu hafta, şimdiye kadar' : 'Haftalık rapor', PAD, 262, 44, { w: 700, c: GOLD });
        const nw = text(String(w.sessions), PAD - 8, 560, 330, { w: 800, ls: -18 });
        text(`/ ${r.target}`, PAD + nw + 26, 478, 84, { w: 700, c: SOFT }); text('seans', PAD + nw + 30, 556, 54, { w: 700 });
        text(r.live ? 'Hafta devam ediyor' : r.trend, PAD, 692, 72, { w: 800, max: IN });
        const y = 810, s = IN / 7;
        r.days.forEach((d, i) => {
            const x = PAD + s * i + s / 2, n = d.sessions.length;
            text(['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'][i], x, y, 30, { w: 600, c: SOFT, a: 'center' });
            g.beginPath(); g.arc(x, y + 72, 42, 0, 7); g.fillStyle = n ? GOLD : CARD; g.fill();
            if (n) { g.strokeStyle = '#191204'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 17, y + 73); g.lineTo(x - 4, y + 87); g.lineTo(x + 19, y + 58); g.stroke(); }
            else text(d.future ? '' : '–', x, y + 83, 34, { c: SOFT, a: 'center' });
        });
        const pc = r.delta === null || !r.delta ? '' : `${delta(r.delta, '%')} geçen haftaya göre`, dm = w.minutes - r.p.minutes, ds = w.sets - r.p.sets;
        tiles(1018, [
            ['Toplam hacim', num(w.volume / 1000, 1), 'ton', pc, r.delta > 0 ? GOOD : r.delta < -10 ? WARN : SOFT],
            ['Antrenman süresi', num(w.minutes), 'dk', r.p.sessions && dm ? `${delta(dm, ' dk')} geçen haftaya göre` : ''],
            ['Tamamlanan set', num(w.sets), 'set', !r.p.sessions ? '' : ds ? `${delta(ds)} geçen haftaya göre` : 'geçen haftayla aynı'],
            ['Kişisel rekor', num(w.prs), '', w.prs ? 'yeni en iyi' : 'bu hafta yok'],
            ['Kardiyo', num(w.km, 1), 'km', r.p.km || w.km ? `önceki hafta ${num(r.p.km, 1)} km` : ''],
            ['Kilo', r.weight ? num(r.weight, 1) : '—', r.weight ? 'kg' : '', r.dw !== null ? `${delta(r.dw, ' kg', 1) || 'değişmedi'}` : r.weight ? '' : 'tartı kaydı yok']
        ]);
        return c;
    }
    function strength(r) {
        const c = page(2, 'Güç', r);
        head('Haftalık hacim', 'son 8 hafta, ton', 330);
        let y = columns(370, 330, r.vols.map(v => ({ ...v, v: v.v / 1000 })), { f: (v) => num(v, 1), hi: 7 });
        head('Kas başına set', 'hedef aralığı 10–20', y + 56);
        y += 92;
        const list = Object.entries(r.muscles), max = Math.max(24, ...list.map(x => x[1])), x0 = PAD + 220, bw = IN - 220 - 84, row = 56;
        box(x0 + SETS[0] / max * bw, y, (SETS[1] - SETS[0]) / max * bw, list.length * row, 10, '#19191e');
        list.forEach(([m, v], i) => {
            const t = y + i * row;
            text(O2.MUSCLES[m], PAD, t + 39, 32, { w: 600 });
            if (v) { g.fillStyle = GOLD; g.beginPath(); g.roundRect(x0, t + 15, Math.max(6, v / max * bw), 26, [0, 8, 8, 0]); g.fill(); }
            text(num(v), W - PAD, t + 39, 32, { w: 800, a: 'right', c: v ? INK : SOFT });
        });
        y += list.length * row + 76;
        const top = r.prs.length ? r.prs : Object.entries(O2.bests()).sort((a, b) => b[1].e1rm - a[1].e1rm).slice(0, 4).map(([ex, b]) => ({ ex, w: b.w, r: b.r }));
        head(r.prs.length ? 'Yeni rekorlar' : 'En iyi setlerin', r.prs.length ? '' : 'bu hafta yeni rekor yok', y);
        if (!top.length) nothing('Ağırlık seansı kaydettikçe en iyi setlerin burada listelenir.', y + 66);
        top.slice(0, Math.floor((H - 150 - y) / 74)).forEach((p, i) => { const t = y + 70 + i * 74; text(p.ex, PAD, t, 36, { w: 600, max: IN - 270 }); text(`${num(p.w, 1)} kg × ${p.r}`, W - PAD, t, 36, { w: 800, a: 'right' }); rule(t + 24); });
        return c;
    }
    function body(r) {
        const c = page(3, 'Hareket ve uyku', r), D = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
        head('Adım', r.steps ? `ortalama ${num(r.steps)}, hedef ${num(r.goals.steps)}` : '', 330);
        if (r.steps) columns(380, 330, r.days.map((d, i) => ({ l: D[i], v: d.steps, future: d.future })), { goal: r.goals.steps });
        else nothing('Bu hafta adım kaydı yok. iPhone uygulamasında "Hareketim otomatik gelsin" açıksa adımların buraya düşer.', 400);
        head('Uyku', r.sleep ? `ortalama ${num(r.sleep, 1)} saat, çizgi 7 saat` : '', 890);
        if (r.sleep) columns(940, 280, r.days.map((d, i) => ({ l: D[i], v: d.sleep, future: d.future })), { goal: 7, f: (v) => num(v, 1) });
        else nothing('Bu hafta uyku kaydı yok. Sabahları tek dokunuşla girersen toparlanman da raporda görünür.', 960);
        const ds = r.steps && r.steps0 ? Math.round((r.steps - r.steps0) / r.steps0 * 100) : 0;
        tiles(1376, [
            ['Egzersiz', num(r.min), 'dk', 'hafta toplamı'], ['Hareket', num(r.kcal), 'kcal', 'günlük ortalama'],
            ['Adım değişimi', ds ? delta(ds, '%') : '—', '', 'geçen haftaya göre', ds > 0 ? GOOD : SOFT], ['Protein', r.protein ? num(r.protein) : '—', r.protein ? 'g' : '', r.protein ? 'günlük ortalama' : 'yeterli öğün kaydı yok']
        ], 200);
        return c;
    }
    function coach(r) {
        const c = page(4, 'Koç notu', r), n = noteOf(r), groups = [['İyi giden', n.iyi, GOOD], ['Eksik kalan', n.eksik, WARN], ['Gelecek hafta', n.hedef, GOLD]].filter(x => x[1].length);
        // Metin sayfaya sığana kadar bir boy küçülür
        let k = 1, plan;
        do {
            const lead = lines(n.ozet, 46 * k, 700, IN), parts = groups.map(([t, l, col]) => ({ t, col, items: l.map(x => lines(x, 38 * k, 500, IN - 48)) }));
            plan = { lead, parts, h: lead.length * 64 * k + parts.reduce((a, p) => a + 128 * k + p.items.reduce((b, i) => b + i.length * 53 * k + 20 * k, 0), 0) };
            k -= .04;
        } while (plan.h > 1420 && k > .5);
        k += .04;
        let y = 336;
        plan.lead.forEach(l => { text(l, PAD, y, 46 * k); y += 64 * k; });
        plan.parts.forEach(p => {
            y += 66 * k; text(p.t, PAD, y, 42 * k, { w: 800 }); y += 62 * k;
            p.items.forEach(i => { g.fillStyle = p.col; g.beginPath(); g.arc(PAD + 11, y - 13 * k, 9, 0, 7); g.fill(); i.forEach(l => { text(l, PAD + 48, y, 38 * k, { w: 500, c: '#dcdce2' }); y += 53 * k; }); y += 20 * k; });
        });
        text(n.ai ? 'Bu not yapay zekâ ile, yalnızca kendi kayıtlarından yazıldı.' : 'Bu not kayıtlarından otomatik çıkarıldı.', PAD, H - 128, 28, { w: 500, c: SOFT });
        return c;
    }
    async function draw(r) {
        try { await Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 40px Manrope`, 'ığşİ'))); } catch (e) { }
        return [cover(r), strength(r), body(r), coach(r)];
    }

    // ==========================================
    // 📄 PDF: her sayfa bir JPEG
    // ==========================================
    const jpeg = (c) => new Promise(ok => c.toBlob(async b => ok(new Uint8Array(await b.arrayBuffer())), 'image/jpeg', .92));
    async function pdf(canvases) {
        const enc = new TextEncoder(), out = [], at = [];
        let size = 0;
        const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); size += b.length; };
        const obj = (i, ...parts) => { at[i] = size; put(`${i} 0 obj\n`); parts.forEach(put); put('\nendobj\n'); };
        const imgs = await Promise.all(canvases.map(jpeg)), pw = W / 2, ph = H / 2;
        put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
        obj(1, '<</Type/Catalog/Pages 2 0 R>>');
        obj(2, `<</Type/Pages/Count ${imgs.length}/Kids[${imgs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
        imgs.forEach((b, i) => {
            const n = 3 + i * 3, s = `q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`;
            obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
            obj(n + 1, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
            obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>\nstream\n`, b, '\nendstream');
        });
        const x = size, total = 3 + imgs.length * 3;
        put(`xref\n0 ${total}\n0000000000 65535 f \n${Array.from({ length: total - 1 }, (_, i) => `${String(at[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
        return new Blob(out, { type: 'application/pdf' });
    }

    // ==========================================
    // 🖼️ TAM EKRAN GÖRÜNTÜLEYİCİ
    // ==========================================
    let cur = null, file = null;
    const layer = () => $('o2-report') || $('oly2-screen').appendChild(Object.assign(document.createElement('div'), { id: 'o2-report', className: 'o2-report' }));
    O2.isReportOpen = () => !!cur;
    const alts = (r) => [`Haftalık rapor, ${r.range}: ${r.w.sessions}/${r.target} seans, ${num(r.w.volume / 1000, 1)} ton, ${r.w.minutes} dakika, ${r.w.prs} rekor.`, `Kas başına set: ${Object.entries(r.muscles).map(([m, v]) => `${O2.MUSCLES[m]} ${v}`).join(', ')}.`, `Günlük ortalama ${num(r.steps)} adım, ${num(r.sleep, 1)} saat uyku.`, (n => `Koç notu: ${[n.ozet, ...n.iyi, ...n.eksik, ...n.hedef].join(' ')}`)(noteOf(r))];
    O2.reportOpen = async (ago = 1) => {
        const r = O2.weekReport(ago), el = layer(), first = !cur;
        cur = r; file = null;
        if (first) {
            if (O2.closeSheet) O2.closeSheet(true);
            if (O2.markLayer) O2.markLayer();
            el.innerHTML = `<header><button class="o2-icon-btn" aria-label="Önceki hafta">${I('chev')}</button><div id="o2-rp-title" role="status"></div><button class="o2-icon-btn" aria-label="Sonraki hafta">${I('chev')}</button><button class="o2-icon-btn" onclick="O2.reportClose()" aria-label="Raporu kapat">${I('close')}</button></header><main tabindex="0" aria-label="Rapor sayfaları"></main><nav aria-hidden="true"></nav><footer><button class="o2-btn o2-btn-gold" onclick="O2.reportShare()">İndir ya da paylaş</button><button class="o2-btn o2-btn-ghost" id="o2-rp-mail" onclick="O2.reportMail()">E-postama gönder</button></footer>`;
            const m = el.querySelector('main');
            m.addEventListener('scroll', () => { const i = Math.round(m.scrollLeft / Math.max(1, (m.scrollWidth - m.clientWidth) / 3)); el.querySelectorAll('nav i').forEach((d, k) => d.classList.toggle('on', k === i)); }, { passive: true });
            requestAnimationFrame(() => el.classList.add('open'));
        }
        const [older, newer] = el.querySelectorAll('header .o2-icon-btn');
        older.onclick = () => O2.reportOpen(cur.ago + 1); newer.onclick = () => O2.reportOpen(cur.ago - 1); newer.disabled = !ago; older.disabled = ago >= 26;
        $('o2-rp-title').innerHTML = `<b>${ago ? 'Haftalık rapor' : 'Bu hafta'}</b><small>${esc(r.range)}</small>`;
        await paint(r, true);
        const had = noteOf(r).ai;
        if (!had && await aiNote(r) && cur === r) await paint(r, false);
    };
    async function paint(r, reset) {
        const m = layer().querySelector('main');
        if (r.empty) { r.pages = null; m.innerHTML = `<p class="o2-rp-none">Bu hafta için kayıt yok. Antrenman, adım ya da uyku kaydettikçe rapor burada oluşur.</p>`; layer().querySelector('nav').innerHTML = ''; layer().classList.add('none'); return; }
        const pages = await draw(r), a = alts(r);
        if (cur !== r) return;
        r.pages = pages; file = null;
        pages.forEach((c, i) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', a[i]); });
        const x = m.scrollLeft;
        layer().classList.remove('none');
        m.replaceChildren(...pages);
        m.scrollLeft = reset ? 0 : x;
        layer().querySelector('nav').innerHTML = pages.map((_, i) => `<i class="${i === Math.round((reset ? 0 : x) / Math.max(1, m.clientWidth)) ? 'on' : ''}"></i>`).join('');
        // Paylaşım penceresi dokunma anında açılmalı: dosya önceden hazırlanır
        pdf(pages).then(b => { if (cur === r && r.pages === pages) file = b; });
    }
    O2.reportClose = () => { if (!cur) return; cur = null; file = null; const el = layer(); el.classList.remove('open'); setTimeout(() => { if (!cur) el.innerHTML = ''; }, 300); };
    const baseBack = O2.back;
    O2.back = () => { if (cur) { O2.reportClose(); return; } baseBack(); };
    document.addEventListener('keydown', (e) => { if (!cur) return; if (e.key === 'Escape') O2.reportClose(); });

    const b64 = (b) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(b); });
    O2.reportShare = async () => {
        if (!cur || !cur.pages) { O2.toast('Bu hafta için rapor yok', 'list'); return; }
        const r = cur, name = `olympus-rapor-${r.id}.pdf`, blob = file || await pdf(r.pages);
        const N = O2.isIOSApp && O2.isIOSApp() && window.Capacitor.Plugins.OlympusNative;
        if (N && N.shareFile) { try { await N.shareFile({ data: await b64(blob), name }); } catch (e) { O2.toast('Paylaşım açılamadı', 'bolt'); } return; }
        const f = new File([blob], name, { type: 'application/pdf' });
        if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 20000);
        O2.toast('Rapor PDF olarak indirildi', 'check');
    };

    // ==========================================
    // ✉️ E-POSTA (aynı içerik, posta istemcilerinin çizebildiği tablolarla)
    // ==========================================
    function mailHTML(r) {
        const n = noteOf(r), P = 'margin:0;font-size:14px;line-height:1.6;color:#c9c9d1;', H3 = (t) => `<p style="margin:26px 0 10px;font-size:16px;font-weight:800;color:#ffffff;">${t}</p>`;
        const bars = (rows, max) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map(([l, v, s]) => { const p = Math.max(v ? 2 : 0, Math.round(v / max * 100)); return `<tr><td width="82" style="padding:5px 0;font-size:13px;color:#a9a9b4;">${esc(l)}</td><td style="padding:5px 8px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${p ? `<td width="${p}%" style="background:#d9b45c;height:12px;font-size:0;line-height:0;border-radius:0 4px 4px 0;">&nbsp;</td>` : ''}${p < 100 ? '<td style="font-size:0;line-height:0;">&nbsp;</td>' : ''}</tr></table></td><td width="64" align="right" style="padding:5px 0;font-size:13px;font-weight:700;color:#ffffff;">${esc(s)}</td></tr>`; }).join('')}</table>`;
        const ul = (t, l) => l.length ? `${H3(t)}${l.map(x => `<p style="${P}padding:3px 0;">• ${esc(x)}</p>`).join('')}` : '';
        const D = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'], M = Object.entries(r.muscles);
        const rows = [['Seans', `${r.w.sessions} / ${r.target}`], ['Toplam hacim', `${num(r.w.volume / 1000, 1)} ton${r.delta ? ` (${delta(r.delta, '%')})` : ''}`], ['Süre', `${num(r.w.minutes)} dk`], ['Kişisel rekor', `${r.w.prs}`]];
        if (r.w.km) rows.push(['Kardiyo', `${num(r.w.km, 1)} km`]);
        if (r.weight) rows.push(['Kilo', `${num(r.weight, 1)} kg${r.dw ? ` (${delta(r.dw, ' kg', 1)})` : ''}`]);
        if (r.steps) rows.push(['Günlük adım', num(r.steps)]);
        if (r.sleep) rows.push(['Ortalama uyku', `${num(r.sleep, 1)} saat`]);
        return `${mailInfoRows(rows)}${H3('Koç notu')}<p style="${P}">${esc(n.ozet)}</p>${ul('İyi giden', n.iyi)}${ul('Eksik kalan', n.eksik)}${ul('Gelecek hafta', n.hedef)}
            ${H3('Haftalık hacim (ton)')}${bars(r.vols.map(v => [v.l, v.v, num(v.v / 1000, 1)]), Math.max(1, ...r.vols.map(v => v.v)))}
            ${H3('Kas başına set')}${bars(M.map(([m, v]) => [O2.MUSCLES[m], v, num(v)]), Math.max(20, ...M.map(x => x[1])))}
            ${r.steps ? `${H3('Adım')}${bars(r.days.map((d, i) => [D[i], d.steps, d.steps ? num(d.steps) : '—']), Math.max(1, ...r.days.map(d => d.steps)))}` : ''}
            <p style="margin:26px 0 0;font-size:13px;line-height:1.6;color:#a9a9b4;">Grafikli raporu PDF olarak indirmek için: Olympus → İlerleme → Haftalık rapor.</p>`;
    }
    O2.sendWeeklyReport = async (ago = 1) => {
        const user = typeof auth !== 'undefined' && auth.currentUser;
        if (!user || !user.email || typeof sendOlympusMail !== 'function') return false;
        const r = O2.weekReport(ago);
        await aiNote(r);
        return !!(await sendOlympusMail({ to_email: user.email, to_name: user.displayName, subject: `Olympus haftalık rapor · ${r.range}`, eyebrow: 'HAFTALIK RAPOR', headline: r.trend, message: r.range, content_html: mailHTML(r) }));
    };
    O2.reportMail = async () => {
        const b = $('o2-rp-mail'), r = cur;
        if (!r || r.empty) { O2.toast('Bu hafta için rapor yok', 'mail'); return; }
        if (typeof auth === 'undefined' || !auth.currentUser || !auth.currentUser.email) { O2.toast('E-posta için hesabınla giriş yap', 'mail'); return; }
        b.disabled = true; b.textContent = 'Gönderiliyor…';
        const ok = await O2.sendWeeklyReport(r.ago);
        if ($('o2-rp-mail')) { b.disabled = false; b.textContent = 'E-postama gönder'; }
        O2.toast(ok ? 'Rapor e-postana gönderildi' : 'Gönderilemedi, internetini kontrol edip tekrar dene', 'mail');
    };

    // ==========================================
    // ⏰ HER HAFTA KENDİLİĞİNDEN
    // ==========================================
    const SEEN = 'oly2_report_seen', MAILED = 'oly2_report_mailed';
    // Pazar seçiliyse o hafta pazar 18:00'den sonra, değilse pazartesiden itibaren biten hafta
    O2.reportDue = (now = new Date()) => { const ago = O2.settings().reportDay === 'sun' && now.getDay() === 0 && now.getHours() >= 18 ? 0 : 1; return { ago, id: O2.dayKey(O2.addDays(O2.weekStart(now), -7 * ago)) }; };
    const busy = () => document.hidden || cur || $('oly2-screen').classList.contains('hidden') || $('ios-lock') || O2.isSheetOpen() || (O2.activeSession && O2.activeSession()) || (O2.isPlayerOpen && O2.isPlayerOpen()) || (O2.isCardioOpen && O2.isCardioOpen()) || document.querySelector('.o2-studio.open, .o2-sprint.open, #o2-inbox.open, .o2-ed-list');
    let waiting = false;
    O2.weeklyAuto = async () => {
        if (waiting || typeof auth === 'undefined' || !auth.currentUser) return;
        const s = O2.settings(), due = O2.reportDue(), old = localStorage.getItem('oly2_last_report_week');
        if (due.ago === 1 && old === O2.isoWeekId() && !localStorage.getItem(MAILED)) localStorage.setItem(MAILED, due.id); // eski sürüm bu haftanın postasını yolladı
        const show = s.reportShow && localStorage.getItem(SEEN) !== due.id, mail = s.weeklyMail && localStorage.getItem(MAILED) !== due.id;
        if (!show && !mail) return;
        if (O2.weekReport(due.ago).empty) return;
        waiting = true;
        try {
            if (show) {
                for (let i = 0; i < 12; i++) {
                    await new Promise(ok => setTimeout(ok, i ? 4000 : 1800));
                    if (localStorage.getItem(SEEN) === due.id) break; // başka cihazda görüldü
                    if (!busy()) { localStorage.setItem(SEEN, due.id); await O2.reportOpen(due.ago); break; }
                }
            }
            if (mail && localStorage.getItem(MAILED) !== due.id) {
                localStorage.setItem(MAILED, due.id);
                if (await O2.sendWeeklyReport(due.ago)) O2.toast('Haftalık raporun e-postana gönderildi', 'mail'); else localStorage.removeItem(MAILED);
            }
        } finally { waiting = false; }
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('oly2-screen').classList.contains('hidden')) O2.maybeSendWeeklyReport(); });
    O2.registerNotifySource('weekly', (day) => { const sun = O2.settings().reportDay === 'sun'; return day.getDay() === (sun ? 0 : 1) ? [{ key: 'weekly', h: sun ? 19 : 9, m: 0, title: 'Haftalık raporun hazır', body: 'Gelişimin, eksiklerin ve gelecek haftanın hedefleri.', action: 'weekly' }] : []; });
    O2.actions = O2.actions || {};
    O2.actions.weekly = () => { const d = O2.reportDue(); localStorage.setItem(SEEN, d.id); O2.reportOpen(d.ago); };
})();
