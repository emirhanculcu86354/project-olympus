// Olympus — Koşularım: haftalık kilometre, en iyi dereceler ve bütün kardiyo geçmişi (Olympus + Strava)
(function () {
    const O2 = window.O2 = window.O2 || {};
    const I = (n) => O2.icon(n), esc = (v) => escapeHTML(v), $ = (id) => document.getElementById(id);
    const KIND = { run: 'Koşu', walk: 'Yürüyüş', ride: 'Bisiklet' };
    let v = { kind: 'run', shown: 20 };
    const list = () => O2.sessions().filter(s => s.type === 'cardio' && s.distanceKm > 0 && (KIND[s.kind] ? s.kind : 'run') === v.kind).sort((a, b) => b.endedAt - a.endedAt);
    const km = (l) => l.reduce((a, s) => a + s.distanceKm, 0);
    const time = (sec) => O2.fmtClock(Math.round(sec));
    function bests(l) {
        const out = [], add = (t, val, s) => { if (s) out.push([t, val, s]); };
        const low = (a, f) => a.length ? a.reduce((x, y) => f(y) < f(x) ? y : x) : null, high = (a, f) => a.length ? a.reduce((x, y) => f(y) > f(x) ? y : x) : null;
        [100, 200, 400, 800, 1000, 1500, 3000, 5000].forEach(m => { const s = low(l.filter(x => x.sprint === m), x => x.timeSec); add(m >= 1000 ? `${O2.fmtNum(m / 1000, m % 1000 ? 1 : 0)} km` : `${m} m`, s && `${s.timeSec >= 60 ? time(s.timeSec) : O2.fmtNum(s.timeSec, 1) + ' sn'}`, s); });
        if (v.kind === 'run') {
            // Kilometre bölümü: 2 dakikadan kısa olan GPS sıçramasıdır
            const w = l.map(s => ({ s, t: Math.min(...(s.splits || []).filter(x => x >= 120 && x < 900), Infinity) })).filter(x => x.t < Infinity), k = low(w, x => x.t);
            add('En hızlı kilometre', k && time(k.t), k && k.s);
            [5, 10, 21.1].forEach(d => { const s = low(l.filter(x => x.distanceKm >= d && x.distanceKm < d * 1.25 && x.paceSec > 130), x => x.paceSec); add(`${O2.fmtNum(d, d % 1 ? 1 : 0)} km temposu`, s && O2.fmtPace(s.paceSec), s); });
        }
        const f = high(l, x => x.distanceKm); add('En uzun', f && `${O2.fmtNum(f.distanceKm, 2)} km`, f);
        return out;
    }
    function body() {
        const l = list(), now = new Date(), w0 = O2.weekStart(), mon = new Date(now.getFullYear(), now.getMonth(), 1), yr = new Date(now.getFullYear(), 0, 1), since = (d) => l.filter(s => s.endedAt >= d.getTime());
        const weeks = Array.from({ length: 12 }, (_, i) => { const a = O2.addDays(w0, -7 * (11 - i)), b = O2.addDays(a, 7), x = l.filter(s => s.endedAt >= a && s.endedAt < b); return { a, km: km(x) }; }), max = Math.max(...weeks.map(w => w.km), 1);
        const month = (s) => new Date(s.endedAt).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
        let last = '';
        return `<div class="o2-segment o2-rn-seg">${Object.entries(KIND).map(([k, n]) => `<button class="${k === v.kind ? 'active' : ''}" onclick="O2.runKind('${k}')">${n}</button>`).join('')}</div>
            ${!l.length ? `<p class="o2-mv-none">Henüz ${KIND[v.kind].toLocaleLowerCase('tr')} kaydın yok.</p><div class="o2-grid-2"><button class="o2-btn o2-btn-gold" onclick="O2.cardioSheet()">Kardiyo başlat</button><button class="o2-btn o2-btn-ghost" onclick="O2.stravaSheet()">Strava'dan al</button></div>` : `
            <div class="o2-rn-tot"><div><b>${O2.fmtNum(km(since(w0)), 1)}</b><span>km bu hafta</span></div><div><b>${O2.fmtNum(km(since(mon)), 1)}</b><span>km bu ay</span></div><div><b>${O2.fmtNum(km(since(yr)), 0)}</b><span>km bu yıl</span></div></div>
            <div class="o2-mv-bars o2-rn-bars" style="--c:var(--o2-orange)" role="img" aria-label="Son 12 haftanın kilometresi">${weeks.map((w, i) => `<button tabindex="-1" class="${i === 11 ? 'on' : ''}"><i style="height:${w.km ? Math.max(3, w.km / max * 100) : 0}%"></i></button>`).join('')}</div>
            <div class="o2-mv-x o2-rn-bars">${weeks.map((w, i) => `<span>${i % 3 === 2 ? w.a.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : ''}</span>`).join('')}</div>
            <div class="o2-section-head"><h3>En iyilerin</h3></div>
            <div class="o2-card" style="padding:4px 16px"><div class="o2-list">${bests(l).map(([t, x, s]) => `<div class="o2-row is-tap" onclick="O2.sessionSheet('${esc(s.id)}')"><div class="o2-row-main"><h5>${t}</h5><p>${O2.prettyDate(s.dayKey)}</p></div><div class="o2-row-end"><strong>${x}</strong></div></div>`).join('')}</div></div>
            ${l.slice(0, v.shown).map(s => { const m = month(s), h = m !== last ? `<div class="o2-section-head"><h3>${m[0].toLocaleUpperCase('tr') + m.slice(1)}</h3><span class="o2-link" style="color:var(--o2-text-2)">${O2.fmtNum(km(l.filter(x => month(x) === m)), 1)} km</span></div>` : ''; last = m; return `${h}<div class="o2-row is-tap o2-rn-row" onclick="O2.sessionSheet('${esc(s.id)}')"><div class="o2-row-main"><h5>${esc(s.title)}</h5><p>${O2.prettyDate(s.dayKey)} · ${time(s.durationSec)}</p></div><div class="o2-row-end"><strong>${O2.fmtNum(s.distanceKm, 2)}</strong>km · ${v.kind === 'ride' ? `${O2.fmtNum(s.distanceKm / (s.durationSec / 3600 || 1), 1)} km/s` : O2.fmtPace(s.paceSec)}</div></div>`; }).join('')}
            ${l.length > v.shown ? `<button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:16px" onclick="O2.runMore()">Daha eski ${l.length - v.shown} kayıt</button>` : ''}`}`;
    }
    const paint = () => { const b = $('o2-rn'); if (b) b.innerHTML = body(); };
    O2.runSheet = () => { v.shown = 20; O2.sheet('Koşularım', '<div id="o2-rn"></div>'); paint(); };
    O2.runKind = (k) => { v = { kind: k, shown: 20 }; O2.haptic(8); paint(); };
    O2.runMore = () => { v.shown += 40; paint(); };
})();
