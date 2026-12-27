// Olympus Akademi — Mülakat raporu: başlangıçtan bugüne gelişim, hedefe kalan fark, mülakat gününe projeksiyon
// Üç çıktı aynı modelden üretilir: uygulama içi ekran (SVG grafik), e-posta (tablo grafik; e-posta istemcileri SVG göstermez) ve PDF.
// Ayarlar oly2_academy içinde: report = { goal: hedef puan, start: başlangıç günü, weekly: her hafta e-posta, sentWeek }
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS;
    const I = (n, c) => O2.icon(n, c);
    const esc = (v) => escapeHTML(v);
    const $ = (id) => document.getElementById(id);
    const DAY = 864e5;
    const num = (v, d = 1) => O2.fmtNum(v, d);
    const conf = (st) => ({ goal: 100, start: '', weekly: false, sentWeek: '', ...(st.report || {}) });
    const fmtDate = (d) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const shortDate = (d) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });

    // ==========================================
    // 🧮 MODEL
    // ==========================================
    // Verilen puana karşılık gelen sonuç (resmi tablo yoksa baraj 60, tam puan 100 arası doğrusal)
    function valueFor(ev, n, pts) {
        if (n.table) { const rows = n.table.filter(r => r[1] >= pts); return (rows[rows.length - 1] || n.table[0])[0]; }
        const v = n.pass + (n.target - n.pass) * Math.max(0, pts - 60) / 40;
        return ev.unit === 'sn' ? Math.round(v * 10) / 10 : Math.ceil(v);
    }

    // En küçük kareler: günlük değişim. En az iki farklı gün ve 7 günlük aralık ister.
    function slope(pts) {
        if (pts.length < 2 || pts[pts.length - 1].t - pts[0].t < 7 * DAY) return null;
        const x = pts.map(p => p.t / DAY), y = pts.map(p => p.v);
        const mx = x.reduce((a, b) => a + b) / x.length, my = y.reduce((a, b) => a + b) / y.length;
        const den = x.reduce((a, v) => a + (v - mx) ** 2, 0);
        return den ? x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / den : null;
    }

    function eventModel(st, ev, cfg, target) {
        const A = O2.acad, n = A.norm(st, ev), low = ev.better === 'low';
        const pts = A.myTests(st).filter(t => t.res && t.res[ev.id] !== undefined && (!cfg.start || t.d >= cfg.start))
            .map(t => ({ t: +O2.parseDate(t.d), v: t.res[ev.id], sc: A.score(ev, t.res[ev.id], n) })).sort((a, b) => a.t - b.t);
        const goal = valueFor(ev, n, Math.max(cfg.goal, A.passPts(n)));
        const base = { ev, n, low, pts, goal };
        if (!pts.length) return base;
        const first = pts[0], last = pts[pts.length - 1];
        const gapTo = (x) => Math.max(0, low ? last.v - x : x - last.v);
        const gain = low ? first.v - last.v : last.v - first.v; // artı = gelişme
        const total = low ? first.v - goal : goal - first.v;
        const gap = Math.round(gapTo(goal) * 10) / 10;
        const k = slope(pts), weeks = target ? target.left / 7 : null;
        let proj = null;
        if (k !== null && target) {
            // Doğrusal tahmin; tam puan değerinin ötesine geçmez, gerileme varsa sıfırın altına inmez
            const raw = last.v + k * target.left;
            const v = low ? Math.max(n.target, raw) : Math.min(n.target, Math.max(0, raw));
            const val = ev.unit === 'sn' ? Math.round(v * 10) / 10 : Math.floor(v);
            proj = { v: val, sc: A.score(ev, val, n), t: +target.date };
        }
        return {
            ...base, first, last, gain: Math.round(gain * 10) / 10, gap, gapPass: Math.round(gapTo(n.pass) * 10) / 10,
            best: A.best(st, ev), progress: gap === 0 ? 100 : total > 0 ? Math.round(O2.clamp(gain / total) * 100) : 0,
            perWeek: k === null ? null : k * 7 * (low ? -1 : 1), need: gap && weeks >= 1 ? gap / weeks : null, proj,
            passed: last.sc >= A.passPts(n)
        };
    }

    function build() {
        const A = O2.acad, st = A.state(), cfg = conf(st), target = O2.interviewTarget ? O2.interviewTarget() : null;
        // Fiziki test mülakattan önce yapılır: gelişim tahmini o güne kadar hesaplanır
        const fitness = O2.examTarget ? O2.examTarget('fitness') : null, testDay = fitness || target;
        const events = A.eventsOf(st).map(ev => eventModel(st, ev, cfg, testDay));
        const prep = A.prep(st), body = A.bodyCheck(st);
        const firstTest = events.flatMap(e => e.pts.map(p => p.t)).sort((a, b) => a - b)[0];
        const start = cfg.start ? O2.parseDate(cfg.start) : firstTest ? new Date(firstTest) : null;
        const weights = (LS.get('olympus_history', []) || []).map(h => ({ d: O2.parseDate(h.date), v: parseFloat(h.weight) }))
            .filter(x => x.d && x.v && (!start || x.d >= start)).sort((a, b) => a.d - b.d);
        const weeks = Array.from({ length: 8 }, (_, i) => O2.weekStats(7 - i)).map(w => ({ label: shortDate(w.start), sessions: w.sessions, km: w.km || 0 }));
        const docs = A.docList(st), have = st.docs[st.track] || {};
        const ai = (LS.get('oly2_ai_interviews', []) || []).filter(x => x.score).slice(-8);
        const m = {
            st, cfg, target, fitness, events, prep, body, start, weights, weeks, ai,
            branch: A.branchOf(st).name, track: A.trackOf(st).name, color: A.branchOf(st).color,
            quiz: st.quiz[st.branch] || null, missingDocs: docs.filter((_, i) => !have[i]),
            next: O2.examNextStages ? O2.examNextStages() : [], weightsText: O2.examWeights ? O2.examWeights() : ''
        };
        m.elapsed = start ? Math.max(0, Math.round((O2.startOfDay() - O2.startOfDay(start)) / DAY)) : null;
        m.advice = advice(m);
        return m;
    }

    const unit = (ev) => ev.unit === 'sn' ? 'sn' : 'tekrar';
    const val = (e, v) => O2.acad.fmtVal(e.ev, v);
    const bodyGap = (b) => !b || b.ok === null ? 0 : b.w > b.maxW ? b.w - b.maxW : b.w < b.minW ? b.minW - b.w : 0;

    // Önce eleme riski, sonra puan kazandıran işler
    function advice(m) {
        const out = [];
        m.events.forEach(e => {
            if (!e.last) out.push([1, `${e.ev.name} için ilk sonucunu kaydet; gelişim buna göre hesaplanır.`]);
            else if (!e.passed) out.push([0, `${e.ev.name} barajın altında. Baraja ${num(e.gapPass)} ${unit(e.ev)} kaldı, öncelik bu olsun.`]);
            else if (e.gain < 0) out.push([2, `${e.ev.name} başlangıca göre ${num(-e.gain)} ${unit(e.ev)} geriledi. Dinlenmeni ve antrenman yükünü gözden geçir.`]);
            else if (e.need && e.perWeek !== null && e.perWeek < e.need) out.push([3, `${e.ev.name}: hedef için haftada ${num(e.need)} ${unit(e.ev)} gelişim gerekiyor, şu anki hızın ${num(Math.max(0, e.perWeek))}.`]);
        });
        if (m.body && m.body.ok === false) {
            const g = bodyGap(m.body);
            if (m.body.hOk === false) out.push([0, 'Boyun girilen asgari sınırın altında görünüyor. İlandaki boy şartını kontrol et.']);
            if (g) out.push([0, `Kilon aralığın dışında. ${num(g)} kg ${m.body.w > m.body.maxW ? 'vermen' : 'alman'} gerekiyor.`]);
        }
        if (m.prep.interview < 60) out.push([2, `Bildiğin mülakat kartı: ${m.prep.known}/${m.prep.qTotal}. Günde 10 kartla ${Math.ceil((m.prep.qTotal - m.prep.known) / 10)} günde bitirebilirsin.`]);
        if (m.missingDocs.length) out.push([4, `${m.missingDocs.length} belge eksik: ${m.missingDocs.slice(0, 3).join(', ')}${m.missingDocs.length > 3 ? '…' : ''}`]);
        return out.sort((a, b) => a[0] - b[0]).slice(0, 5).map(x => x[1]);
    }

    // ==========================================
    // 📈 ÇİZGİ GRAFİK (SVG): sonuçlar, baraj, hedef ve mülakat gününe tahmin
    // ==========================================
    function lineChart(e, T) {
        if (!e.last) return '';
        const W = 340, H = 170, L = 38, R = 14, top = 14, B = 24;
        const t0 = e.pts[0].t, t1 = Math.max(e.proj ? e.proj.t : 0, e.last.t, t0 + DAY);
        const vals = [...e.pts.map(p => p.v), e.n.pass, e.goal, ...(e.proj ? [e.proj.v] : [])];
        const pad = (Math.max(...vals) - Math.min(...vals)) * .12 || 1, lo = Math.min(...vals) - pad, hi = Math.max(...vals) + pad;
        const x = (t) => L + (t - t0) / (t1 - t0) * (W - L - R);
        const y = (v) => { const f = (v - lo) / (hi - lo); return top + (e.low ? f : 1 - f) * (H - top - B); }; // yukarısı her zaman daha iyi
        const txt = (tx, ty, s, c, a = 'start') => `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="10" font-weight="700" fill="${c}" text-anchor="${a}">${s}</text>`;
        const ref = (v, c) => `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${c}" stroke-width="1.2" stroke-dasharray="4 4"/>${txt(L - 5, y(v) + 3, val(e, v).replace(' sn', ''), c, 'end')}`;
        const path = e.pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
        const dots = e.pts.map(p => `<circle cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3.5" fill="${T.accent}"/>`).join('');
        const lx = x(e.last.t), ly = y(e.last.v);
        const proj = e.proj && e.proj.t > e.last.t ? `<line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${x(e.proj.t).toFixed(1)}" y2="${y(e.proj.v).toFixed(1)}" stroke="${T.accent}" stroke-width="2" stroke-dasharray="3 5" opacity=".7"/><circle cx="${x(e.proj.t).toFixed(1)}" cy="${y(e.proj.v).toFixed(1)}" r="4" fill="${T.card}" stroke="${T.accent}" stroke-width="2"/>` : '';
        return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(e.ev.name)} gelişim grafiği" font-family="Manrope,Arial,sans-serif">
            ${ref(e.n.pass, T.bad)}${e.goal !== e.n.pass ? ref(e.goal, T.good) : ''}
            <path d="${path}" fill="none" stroke="${T.accent}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${proj}${dots}
            ${txt(L, H - 7, shortDate(new Date(t0)), T.muted)}${txt(W - R, H - 7, shortDate(new Date(t1)) + (e.proj ? ' · sınav' : ''), T.muted, 'end')}
        </svg>`;
    }
    const legend = (e, T) => `<span style="color:${T.bad}">- - baraj</span> &nbsp; <span style="color:${T.good}">- - hedef</span>${e.proj ? ` &nbsp; <span style="color:${T.accent}">··· tahmin</span>` : ''}`;

    const summary = (e) => {
        if (!e.last) return 'Henüz sonuç kaydı yok.';
        const s = [];
        if (e.pts.length > 1) s.push(e.gain > 0 ? `Başlangıca göre ${num(e.gain)} ${unit(e.ev)} ${e.low ? 'hızlandın' : 'arttı'}` : e.gain < 0 ? `Başlangıca göre ${num(-e.gain)} ${unit(e.ev)} geriledi` : 'Başlangıçla aynı');
        s.push(e.gap ? `hedefe ${num(e.gap)} ${unit(e.ev)} kaldı` : 'hedefe ulaştın');
        if (!e.passed) s.push(`baraja ${num(e.gapPass)} ${unit(e.ev)} var`);
        const text = s.join(', ');
        return text[0].toLocaleUpperCase('tr') + text.slice(1) + '.' + (e.need ? ` Haftalık gereken gelişim: ${num(e.need)} ${unit(e.ev)}.` : '');
    };
    const projText = (e) => e.proj ? `Bu hız korunursa sınav gününde: ${val(e, e.proj.v)} (${num(e.proj.sc)} puan). Gelişim zamanla yavaşlayabilir.` : e.last && e.pts.length < 2 ? 'Tahmin için en az bir hafta arayla iki sonuç gerekir.' : '';
    const targetText = (t) => !t ? 'Mülakat tarihi bilinmiyor' : `${t.est ? 'Tahmini mülakat' : 'Mülakat'}: ${fmtDate(t.date)}`;

    const fitnessText = (t) => t ? `${t.est ? 'Tahmini fiziki test' : 'Fiziki test'}: ${fmtDate(t.date)} (${t.left} gün)` : '';

    // ==========================================
    // 📱 UYGULAMA İÇİ EKRAN
    // ==========================================
    O2.interviewReportCard = () => {
        const t = O2.interviewTarget ? O2.interviewTarget() : null;
        return `<div class="o2-card is-tap" style="margin-top:12px" onclick="O2.interviewReport()"><div class="o2-coach">
            <div class="o2-coach-orb">${I('progress')}</div>
            <div style="flex:1"><h4>Mülakat raporu</h4><p>Hedefe kalan fark, gelişim grafikleri${t ? ` ve ${t.left} gün sonrası için tahmin` : ''} · e-posta ya da PDF</p></div>${I('chev', 'chev')}</div></div>`;
    };

    O2.interviewReport = async () => {
        if (O2.examCalendarReady) await O2.examCalendarReady();
        const m = build();
        const css = getComputedStyle($('oly2-screen'));
        const T = { accent: m.color, card: css.getPropertyValue('--o2-surface').trim(), good: '#3ddc97', bad: '#ff7a45', muted: '#8b8b96' };
        const cells = (list) => `<div class="o2-rep-nums">${list.map(([l, v, c]) => `<div><small>${l}</small><b${c ? ` style="color:${c}"` : ''}>${v}</b></div>`).join('')}</div>`;
        const max = Math.max(1, ...m.weeks.map(w => w.sessions));
        O2.sheet('Mülakat raporu', `
            <div class="o2-tl-hero" style="--acad:${m.color}"><strong>${m.target ? m.target.left : '—'}</strong><div><h4>${m.target ? 'gün kaldı' : 'Tarih yok'} · ${esc(m.branch)} ${esc(m.track)}</h4>
                <p>${esc(targetText(m.target))}${m.target && m.target.est ? ` · ${esc(m.target.source)}` : ''}${m.fitness ? `<br><b>${esc(fitnessText(m.fitness))}</b>` : ''}</p></div></div>
            ${cells([['Hazırlık', `${m.prep.total}/100`], ['Fiziki', m.prep.fitness], ['Mülakat', m.prep.interview], ['Belge', `${m.prep.docDone}/${m.prep.docTotal}`]])}

            <div class="o2-grid-2" style="margin-top:14px">
                <button class="o2-btn o2-btn-gold" id="o2-rep-send" onclick="O2.mailInterviewReport()">${I('mail')}E-postama gönder</button>
                <button class="o2-btn o2-btn-ghost" onclick="O2.printInterviewReport()">${I('list')}PDF</button>
            </div>
            <div class="o2-toggle-row" onclick="O2.reportSet({ weekly: ${!m.cfg.weekly} })"><div><h5>Her hafta e-postala</h5><p>Haftanın ilk açılışında güncel rapor gelir.</p></div><span class="o2-switch ${m.cfg.weekly ? 'on' : ''}"></span></div>
            <div class="o2-field" style="margin-top:14px"><label>Hedef puan</label><div class="o2-segment">${[70, 85, 100].map(g => `<button class="${g === m.cfg.goal ? 'active' : ''}" onclick="O2.reportSet({ goal: ${g} })">${g}</button>`).join('')}</div></div>
            <div class="o2-field"><label>Gelişim başlangıcı (boşsa ilk testin)</label><input class="o2-input" type="date" value="${esc(m.cfg.start)}" max="${O2.dayKey()}" onchange="O2.reportSet({ start: this.value })"></div>

            ${m.advice.length ? `<div class="o2-section-head"><h3>Önceliklerin</h3></div><div class="o2-card"><ul class="o2-coach-list" style="margin:0">${m.advice.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}

            <div class="o2-section-head"><h3>Fiziki test gelişimi</h3></div>
            ${m.events.map(e => `<div class="o2-card o2-rep-ev">
                <div class="o2-acad-ev-head"><div><h5>${esc(e.ev.name)}</h5><p>${e.pts.length} sonuç · baraj ${val(e, e.n.pass)}</p></div>
                    <div class="o2-acad-ev-val"><strong>${e.last ? val(e, e.last.v) : '—'}</strong><small style="color:${e.last && !e.passed ? 'var(--o2-red)' : 'var(--o2-green)'}">${e.last ? `${num(e.last.sc)} puan` : ''}</small></div></div>
                ${e.last ? `${cells([['Başlangıç', val(e, e.first.v)], ['En iyi', val(e, e.best)], ['Hedef', val(e, e.goal)], ['Kalan', e.gap ? `${num(e.gap)}` : '✓', e.gap ? '' : 'var(--o2-green)']])}
                ${lineChart(e, T)}<small style="font-size:11px;font-weight:700">${legend(e, T)}</small>` : ''}
                <p class="o2-rep-note">${esc(summary(e))} ${esc(projText(e))}</p>
            </div>`).join('')}

            <div class="o2-section-head"><h3>Kilo ve antrenman</h3></div>
            <div class="o2-card">
                <p class="o2-rep-note" style="margin:0">${esc(bodyText(m))}</p>
                <div style="display:flex;align-items:flex-end;gap:6px;height:90px;margin-top:14px">${m.weeks.map(w => `<div style="flex:1;text-align:center"><small style="font-size:11px;font-weight:800">${w.sessions}</small><div style="height:${Math.max(3, Math.round(w.sessions / max * 60))}px;border-radius:6px;background:${w.sessions ? m.color : 'var(--o2-line-2)'}"></div></div>`).join('')}</div>
                <small style="font-size:11px;color:var(--o2-text-3)">Son 8 haftanın seans sayısı · ${num(m.weeks.reduce((a, w) => a + w.km, 0))} km kardiyo</small>
            </div>
            <div class="o2-section-head"><h3>Mülakat hazırlığı</h3></div>
            <div class="o2-card">${cells([['Bilinen kart', `${m.prep.known}/${m.prep.qTotal}`], ['Rütbe testi', m.quiz ? `${m.quiz}/10` : '—'], ['Son mülakat', m.ai.length ? `${m.ai[m.ai.length - 1].score}` : '—'], ['Son 14 gün', `${m.prep.active} gün`]])}
                ${m.weightsText ? `<p class="o2-rep-note">${esc(m.weightsText)}</p>` : ''}</div>`);
    };

    function bodyText(m) {
        const b = m.body;
        if (!b || b.ok === null) return 'Boy ve kilonu girersen uygunluk ve kalan fark burada görünür.';
        const g = bodyGap(b), w = m.weights, d = w.length > 1 ? w[w.length - 1].v - w[0].v : null;
        return `${num(b.w)} kg · uygun aralık ${num(b.minW)}-${num(b.maxW)} kg. ${g ? `Aralığa ${num(g)} kg kaldı.` : 'Kilon aralıkta.'}${d !== null ? ` Başlangıçtan beri ${d > 0 ? '+' : ''}${num(d)} kg.` : ''}`;
    }

    O2.reportSet = (p) => {
        O2.acad.update(st => { st.report = { ...conf(st), ...p }; }, false);
        const body = document.querySelector('#o2-sheet-layer .o2-sheet-body'), y = body ? body.scrollTop : 0;
        O2.interviewReport().then(() => { const b = document.querySelector('#o2-sheet-layer .o2-sheet-body'); if (b) b.scrollTop = y; });
    };

    // ==========================================
    // ✉️ E-POSTA / PDF GÖVDESİ (satır içi stil; grafikler tablo hücreleriyle)
    // ==========================================
    const MAIL = { card: '#17171b', line: '#2a2a31', text: '#ffffff', sub: '#b4b4be', muted: '#8b8b96', good: '#3ddc97', bad: '#ff7a45', track: '#2a2a31' };
    const PRINT = { card: '#ffffff', line: '#e2e2e6', text: '#17171b', sub: '#44444c', muted: '#6e6e78', good: '#16875a', bad: '#c8501f', track: '#ececef' };

    function document_(m, C, svg) {
        const T = { ...C, accent: C === PRINT ? '#8a6414' : m.color };
        const table = (inner, style = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;${style}">${inner}</table>`;
        const card = (inner) => table(`<tr><td style="padding:16px;background:${C.card};border:1px solid ${C.line};border-radius:14px">${inner}</td></tr>`, 'border-collapse:separate;margin:0 0 12px');
        const h = (t) => `<div style="margin:22px 0 10px;font-size:15px;font-weight:800;color:${C.text}">${t}</div>`;
        const p = (t, c = C.sub) => `<div style="margin-top:8px;font-size:13px;line-height:1.55;color:${c}">${t}</div>`;
        const kpis = (list) => table(`<tr>${list.map(([l, v, c]) => `<td width="${Math.floor(100 / list.length)}%" valign="top" style="padding:4px 4px 4px 0"><div style="font-size:11px;color:${C.muted}">${l}</div><div style="font-size:17px;font-weight:800;color:${c || C.text}">${v}</div></td>`).join('')}</tr>`);
        const hbar = (pct, c) => { const w = Math.max(0, Math.min(100, Math.round(pct))); return table(`<tr>${w ? `<td width="${w}%" style="height:10px;background:${c};font-size:0;line-height:0;border-radius:5px">&nbsp;</td>` : ''}${w < 100 ? `<td width="${100 - w}%" style="height:10px;background:${C.track};font-size:0;line-height:0;border-radius:5px">&nbsp;</td>` : ''}</tr>`, 'border-collapse:separate;margin-top:6px'); };
        const vbars = (list, maxH = 80) => { const max = Math.max(1, ...list.map(b => b.h)); return table(`<tr>${list.map(b => `<td valign="bottom" align="center" style="padding:0 2px;height:${maxH + 20}px"><div style="font-size:11px;font-weight:800;color:${C.text}">${b.top}</div><div style="height:${Math.max(3, Math.round(b.h / max * maxH))}px;background:${b.c};border-radius:4px 4px 0 0;font-size:0;line-height:0">&nbsp;</div></td>`).join('')}</tr><tr>${list.map(b => `<td align="center" style="padding-top:4px;font-size:10px;color:${C.muted}">${b.label}</td>`).join('')}</tr>`, 'margin-top:12px;table-layout:fixed'); };

        const event = (e) => {
            const n = `<div style="font-size:15px;font-weight:800;color:${C.text}">${esc(e.ev.name)}</div>`;
            if (!e.last) return card(n + p('Henüz sonuç kaydı yok.'));
            const bars = e.pts.slice(-8).map(x => ({ h: x.sc, top: val(e, x.v), label: shortDate(new Date(x.t)), c: x.sc >= O2.acad.passPts(e.n) ? T.accent : C.bad }));
            if (e.proj) bars.push({ h: e.proj.sc, top: val(e, e.proj.v), label: 'Tahmin', c: C.muted });
            return card(`${n}
                ${kpis([['Başlangıç', val(e, e.first.v)], ['Şimdi', val(e, e.last.v), e.passed ? C.good : C.bad], ['Hedef', val(e, e.goal)], ['Kalan fark', e.gap ? `${num(e.gap)} ${unit(e.ev)}` : '✓', e.gap ? C.text : C.good]])}
                <div style="margin-top:8px;font-size:11px;color:${C.muted}">Başlangıçtan hedefe: %${e.progress}</div>${hbar(e.progress, T.accent)}
                ${svg ? lineChart(e, T) + `<div style="font-size:11px;font-weight:700">${legend(e, T)}</div>` : vbars(bars) + `<div style="margin-top:6px;font-size:11px;color:${C.muted}">Sütun yüksekliği puanı gösterir. Baraj ${val(e, e.n.pass)}.</div>`}
                ${p(`${esc(summary(e))} ${esc(projText(e))}`)}`);
        };
        return `
            ${card(`<div style="font-size:12px;color:${C.muted}">${esc(m.branch)} · ${esc(m.track)}</div>
                <div style="margin-top:4px;font-size:34px;font-weight:800;color:${T.accent}">${m.target ? `${m.target.left} gün` : '—'}</div>
                ${p(`<b style="color:${C.text}">${esc(targetText(m.target))}</b>${m.target ? `<br>${esc(m.target.source)}` : ''}${m.fitness ? `<br><b style="color:${C.text}">${esc(fitnessText(m.fitness))}</b>` : ''}`)}
                ${m.start ? p(`Gelişim başlangıcı: ${fmtDate(m.start)} (${m.elapsed} gün önce)`, C.muted) : ''}`)}
            ${h('Genel hazırlık')}${card(`${[['Toplam', m.prep.total], ['Fiziki', m.prep.fitness], ['Mülakat bilgisi', m.prep.interview], ['Belgeler', m.prep.docPct], ['İstikrar', m.prep.consistency]].map(([l, v]) => `<div style="margin-top:8px;font-size:12px;color:${C.sub}">${l}: <b style="color:${C.text}">${v}/100</b></div>${hbar(v, T.accent)}`).join('')}`)}
            ${m.advice.length ? h('Önceliklerin') + card(m.advice.map((a, i) => p(`<b style="color:${T.accent}">${i + 1}.</b> ${esc(a)}`)).join('')) : ''}
            ${h('Fiziki test gelişimi')}${m.events.map(event).join('')}
            ${h('Kilo ve antrenman')}${card(`${p(esc(bodyText(m)))}
                ${m.weights.length > 1 ? `<div style="margin-top:10px;font-size:11px;color:${C.muted}">Son tartımlar (kg)</div>${kpis(m.weights.slice(-5).map(w => [shortDate(w.d), num(w.v)]))}` : ''}
                ${vbars(m.weeks.map(w => ({ h: w.sessions, top: w.sessions, label: w.label, c: T.accent })), 60)}<div style="margin-top:6px;font-size:11px;color:${C.muted}">Haftalık seans sayısı · 8 haftada ${num(m.weeks.reduce((a, w) => a + w.km, 0))} km kardiyo</div>`)}
            ${h('Mülakat hazırlığı')}${card(`${kpis([['Bilinen kart', `${m.prep.known}/${m.prep.qTotal}`], ['Rütbe testi', m.quiz ? `${m.quiz}/10` : '—'], ['Çalışılan gün (14)', m.prep.active]])}
                ${m.ai.length ? `<div style="margin-top:10px;font-size:11px;color:${C.muted}">Mülakat Salonu puanları</div>${vbars(m.ai.map(x => ({ h: x.score, top: x.score, label: shortDate(O2.parseDate(x.d)), c: T.accent })), 60)}` : ''}
                ${m.weightsText ? p(`<b>Puanlama:</b> ${esc(m.weightsText)}`) : ''}`)}
            ${m.next.length ? h('Sıradaki aşamalar') + card(m.next.slice(0, 5).map(x => p(`<b style="color:${C.text}">${esc(x.label)}</b> · ${esc(x.text)}${x.est ? ' (tahmin)' : ''}`)).join('')) : ''}`;
    }

    async function send() {
        const user = typeof auth !== 'undefined' && auth.currentUser;
        if (!user || !user.email || typeof sendOlympusMail !== 'function') return false;
        if (O2.examCalendarReady) await O2.examCalendarReady();
        const m = build();
        const res = await sendOlympusMail({
            to_email: user.email, to_name: user.displayName,
            subject: `🛡️ Mülakat raporun · ${m.target ? `${m.target.left} gün kaldı` : `hazırlık ${m.prep.total}/100`}`,
            eyebrow: `${m.branch.toLocaleUpperCase('tr')} MÜLAKAT RAPORU`,
            headline: m.target ? `Mülakata ${m.target.left} gün, hazırlığın ${m.prep.total}/100` : `Hazırlığın ${m.prep.total}/100`,
            message: `${fmtDate(new Date())} itibarıyla durumun, hedefe kalan farklar ve gelişimin aşağıda.`,
            content_html: document_(m, MAIL, false).replace(/\n\s+/g, '')
        });
        return !!res;
    }

    let sending = false;
    O2.mailInterviewReport = async () => {
        const user = typeof auth !== 'undefined' && auth.currentUser;
        if (!user || !user.email) { O2.toast('E-posta için hesabınla giriş yapmalısın', 'mail'); return; }
        if (sending) return;
        sending = true;
        const b = $('o2-rep-send');
        if (b) b.textContent = 'Gönderiliyor…';
        const ok = await send().catch(() => false);
        sending = false;
        if ($('o2-rep-send')) $('o2-rep-send').innerHTML = `${I('mail')}E-postama gönder`;
        O2.toast(ok ? 'Rapor e-postana gönderildi' : 'Rapor gönderilemedi, tekrar dene', ok ? 'mail' : 'bolt');
    };

    O2.printInterviewReport = () => {
        const m = build();
        const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Mülakat raporu · ${O2.dayKey()}</title><style>*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{max-width:720px;margin:0 auto;padding:28px;font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#fff;color:#17171b}h1{margin:0 0 16px;font-size:26px}svg{display:block;width:100%;max-width:520px;margin-top:10px}table{page-break-inside:avoid}@media print{body{padding:0}}</style></head>
            <body><h1>Mülakat raporu</h1>${document_(m, PRINT, true)}<script>setTimeout(function(){window.print()},400)<\/script></body></html>`;
        if (O2.isIOSApp && O2.isIOSApp()) return O2.shareFile(new Blob([html], { type: 'text/html' }), `mulakat-raporu-${O2.dayKey()}.html`);
        const w = window.open('', '_blank');
        if (w) { w.document.open(); w.document.write(html); w.document.close(); return; }
        // Açılır pencere engellendiyse dosya olarak indir
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
        a.download = `mulakat-raporu-${O2.dayKey()}.html`;
        document.body.appendChild(a); a.click(); a.remove();
        O2.toast('Rapor indirildi · açıp yazdır → PDF', 'list');
    };

    // Haftalık gönderim: Training açılışında, haftada bir kez (js/30 haftalık raporuyla aynı an)
    const baseWeekly = O2.maybeSendWeeklyReport;
    O2.maybeSendWeeklyReport = async () => {
        await baseWeekly();
        if (!localStorage.getItem('oly2_academy') || sending) return;
        const week = O2.isoWeekId(), cfg = conf(O2.acad.state());
        if (!cfg.weekly || cfg.sentWeek === week) return;
        sending = true;
        const ok = await send().catch(() => false);
        sending = false;
        if (!ok) return;
        O2.acad.update(st => { st.report = { ...conf(st), sentWeek: week }; }, false);
        O2.toast('Haftalık mülakat raporun e-postana gönderildi', 'mail');
    };
})();
