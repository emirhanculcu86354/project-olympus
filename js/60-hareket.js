// Olympus — Hareket: adım, kalori, mesafe, egzersiz, uyku, nabız ve kilo tek yerde.
// Kaynaklar: iPhone adım sayacı ve Kestirmeler (js/58), Health Connect (js/40), Olympus antrenmanları, elle girilenler.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS, I = (n) => O2.icon(n), esc = (v) => escapeHTML(v);
    const KEY = 'olympus_move_days'; // { "2026-12-27": { steps, dist (m), floors, min, kcal, hours: [24 saatlik adım] } }
    let kept = { raw: null, v: {} };
    const all = () => { const raw = localStorage.getItem(KEY); if (raw !== kept.raw) { let v = {}; try { v = JSON.parse(raw) || {}; } catch (e) { } kept = { raw, v }; } return kept.v; };
    // Aynı gün için gelen değerlerden büyüğü kalır (sayaç gün içinde yalnız artar)
    O2.moveSave = (days) => {
        const m = JSON.parse(JSON.stringify(all()));
        Object.entries(days).forEach(([k, v]) => {
            const o = m[k] = m[k] || {};
            ['steps', 'dist', 'floors', 'min', 'kcal', 'ex'].forEach(f => { if (+v[f] > 0) o[f] = Math.max(o[f] || 0, Math.round(+v[f])); });
            if (Array.isArray(v.hours) && v.hours.length === 24) o.hours = v.hours.map(x => Math.round(+x) || 0);
        });
        const keep = Object.keys(m).sort().slice(-400);
        LS.set(KEY, Object.fromEntries(keep.map(k => [k, m[k]])));
    };
    const byDay = (key, k, how) => { const l = LS.list(key).filter(h => { const d = O2.parseDate(h.date); return d && O2.dayKey(d) === k; }).map(h => parseFloat(h.val !== undefined ? h.val : h.weight)).filter(x => x > 0); return !l.length ? 0 : how === 'sum' ? l.reduce((a, b) => a + b, 0) : how === 'max' ? Math.max(...l) : l[l.length - 1]; };
    const kg = () => parseFloat((LS.get('olympus_profile', {}) || {}).w) || 75;
    O2.moveGoals = () => ({ steps: 8000, min: 30, kcal: O2.settings().kcalGoal || 600, ...(LS.get('oly2_move_goals', {}) || {}) });
    // Telefon yürüme, koşu ve bisikleti kendi sayar, salon seansını saymaz: seans süresi üstüne eklenir. Sağlık'tan gelen egzersiz dakikası (ex) daha büyükse o geçerli.
    const minutes = (m, ses) => { const sum = (l) => Math.round(l.reduce((a, s) => a + (s.durationSec || 0), 0) / 60), run = ses.filter(s => s.type === 'cardio'); return Math.max(m.ex || 0, sum(ses.filter(s => s.type !== 'cardio')) + Math.max(m.min || 0, sum(run))); };
    O2.moveDay = (k = O2.dayKey()) => {
        const m = all()[k] || {}, ses = O2.sessions().filter(s => s.dayKey === k), run = ses.filter(s => s.type === 'cardio');
        const steps = Math.max(m.steps || 0, Math.round(byDay('olympus_cardio_history', k, 'max'))), runKm = run.reduce((a, s) => a + (s.distanceKm || 0), 0);
        const footKm = run.filter(s => s.kind !== 'ride').reduce((a, s) => a + (s.distanceKm || 0), 0), dist = Math.max(m.dist || 0, runKm * 1000);
        const kcalLift = ses.filter(s => s.type !== 'cardio').reduce((a, s) => a + (s.kcal || 0), 0), kcalRun = run.reduce((a, s) => a + (s.kcal || 0), 0);
        // Sağlık'tan gerçek aktif kalori geldiyse o; yoksa antrenmanlar ve yürüyüşten tahmin
        const real = Math.max(m.kcal || 0, byDay('olympus_active_kcal_history', k, 'sum'));
        const walk = Math.max(0, (m.dist || steps * .7) / 1000 - footKm) * kg() * .5, guess = Math.round(kcalLift + kcalRun + walk);
        return {
            k, steps, dist, floors: m.floors || 0, hours: m.hours || null, min: minutes(m, ses),
            kcal: Math.round(real >= guess || m.kcal ? real : guess), est: !(real >= guess || m.kcal) && guess > 0,
            sleep: byDay('olympus_sleep_history', k), rhr: byDay('olympus_bpm_history', k), weight: byDay('olympus_history', k), sessions: ses
        };
    };

    // ---------- Bugün kartı ----------
    const C = { kcal: '#ff7a45', min: '#3ddc97', steps: '#5ac8fa' };
    function rings(d, size, g = O2.moveGoals()) {
        const sw = size / 10.5, one = (v, goal, c, i) => { const r = size / 2 - sw / 2 - i * (sw + 2.5), len = 2 * Math.PI * r, p = Math.min(1, v / goal); return `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${c}" stroke-opacity=".18" stroke-width="${sw}"/>${p > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${(len * p).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}`; };
        return `<svg class="o2-mv-rings" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Kalori ${d.kcal}/${g.kcal}, egzersiz ${d.min}/${g.min} dakika, adım ${d.steps}/${g.steps}">${one(d.kcal, g.kcal, C.kcal, 0)}${one(d.min, g.min, C.min, 1)}${one(d.steps, g.steps, C.steps, 2)}</svg>`;
    }
    const km = (m) => O2.fmtNum(m / 1000, 2);
    O2.moveCard = () => {
        const d = O2.moveDay(), ask = O2.isIOSApp && O2.isIOSApp() && O2.iosPrefs && !O2.iosPrefs().steps;
        return `<div class="o2-card is-tap o2-mv" onclick="O2.moveSheet()">
            ${rings(d, 116)}
            <div class="o2-mv-list">
                <div style="--c:${C.kcal}"><small>Hareket</small><b>${O2.fmtNum(d.kcal)}<i>/${O2.fmtNum(O2.moveGoals().kcal)} kcal</i></b></div>
                <div style="--c:${C.min}"><small>Egzersiz</small><b>${d.min}<i>/${O2.moveGoals().min} dk</i></b></div>
                <div style="--c:${C.steps}"><small>Adım</small><b>${O2.fmtNum(d.steps)}<i>${d.dist ? ` · ${km(d.dist)} km` : ''}</i></b></div>
            </div>
            ${ask ? `<button class="o2-btn o2-btn-ghost o2-btn-block" onclick="event.stopPropagation();O2.toggleIosSteps(true)">Adımlarım otomatik gelsin</button>` : ''}
        </div>`;
    };

    // ---------- Ayrıntı ----------
    const METRICS = {
        steps: ['Adım', C.steps, (v) => O2.fmtNum(v), ''], kcal: ['Kalori', C.kcal, (v) => O2.fmtNum(v), 'kcal'], dist: ['Mesafe', '#a78bfa', (v) => km(v), 'km'], min: ['Egzersiz', C.min, (v) => O2.fmtNum(v), 'dk'],
        sleep: ['Uyku', '#8ea2ff', (v) => O2.fmtNum(v, 1), 'sa'], rhr: ['Nabız', '#ff6b81', (v) => O2.fmtNum(v), 'bpm'], weight: ['Kilo', '#e6c374', (v) => O2.fmtNum(v, 1), 'kg']
    };
    let view = { day: null, metric: 'steps', span: 7 };
    const keyAt = (back) => O2.dayKey(O2.addDays(O2.startOfDay(), -back));
    function chart() {
        const [label, color, f, unit] = METRICS[view.metric], days = Array.from({ length: view.span }, (_, i) => O2.moveDay(keyAt(view.span - 1 - i)));
        const vals = days.map(d => d[view.metric]), have = vals.filter(v => v > 0), line = ['rhr', 'weight'].includes(view.metric), max = Math.max(...have, 1), min = line && have.length ? Math.min(...have) : 0, lo = line ? min - (max - min || max * .1) * .6 : 0;
        const goal = O2.moveGoals()[view.metric], top = Math.max(max, goal && view.metric !== 'weight' ? goal : 0) * (line ? 1 : 1.04);
        if (!have.length) return `<p class="o2-mv-none">Bu dönem için ${label.toLocaleLowerCase('tr')} kaydı yok.</p>`;
        const avg = have.reduce((a, b) => a + b, 0) / have.length;
        return `<div class="o2-mv-sum"><b>${f(avg)}</b> ${unit} <span>günlük ortalama</span></div>
            <div class="o2-mv-bars ${view.span > 7 ? 'many' : ''}" style="--c:${color}">${goal && goal <= top ? `<u style="bottom:${(goal - lo) / (top - lo) * 100}%"><span>hedef</span></u>` : ''}${days.map((d, i) => `<button onclick="O2.movePick('${d.k}')" class="${d.k === view.day ? 'on' : ''}" aria-label="${esc(O2.prettyDate(d.k))}: ${vals[i] ? f(vals[i]) + ' ' + unit : 'kayıt yok'}"><i style="height:${vals[i] ? Math.max(3, (vals[i] - lo) / (top - lo) * 100) : 0}%"></i></button>`).join('')}</div>
            <div class="o2-mv-x ${view.span > 7 ? 'many' : ''}">${days.map((d, i) => `<span>${view.span === 7 ? O2.parseDate(d.k).toLocaleDateString('tr-TR', { weekday: 'short' }) : i % 7 === view.span % 7 ? O2.parseDate(d.k).getDate() : ''}</span>`).join('')}</div>`;
    }
    const hourBars = (h) => { const max = Math.max(...h, 1); return `<div class="o2-section-head"><h3>Saat saat adım</h3></div><div class="o2-mv-bars hours" style="--c:${C.steps}" role="img" aria-label="En hareketli saat ${h.indexOf(max)}:00">${h.map(v => `<button tabindex="-1"><i style="height:${v ? Math.max(3, v / max * 100) : 0}%"></i></button>`).join('')}</div><div class="o2-mv-x hours"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>`; };
    function body() {
        const d = O2.moveDay(view.day), g = O2.moveGoals(), cell = (l, v, u, c, act) => `<button class="o2-mv-cell" ${act ? `onclick="${act}"` : 'tabindex="-1"'}><small style="color:${c}">${l}</small><b>${v || '—'}</b><span>${v ? u : 'kayıt yok'}</span></button>`;
        return `
            <div class="o2-mv-top">${rings(d, 168, g)}<div class="o2-mv-list big">
                <div style="--c:${C.kcal}"><small>Hareket${d.est ? ' (tahmini)' : ''}</small><b>${O2.fmtNum(d.kcal)}<i>/${O2.fmtNum(g.kcal)} kcal</i></b></div>
                <div style="--c:${C.min}"><small>Egzersiz</small><b>${d.min}<i>/${g.min} dk</i></b></div>
                <div style="--c:${C.steps}"><small>Adım</small><b>${O2.fmtNum(d.steps)}<i>/${O2.fmtNum(g.steps)}</i></b></div></div></div>
            <div class="o2-mv-grid">
                ${cell('Mesafe', d.dist ? km(d.dist) : '', 'km', '#a78bfa')}${cell('Kat', d.floors, 'kat çıkıldı', '#c4a37a')}${cell('Uyku', d.sleep ? O2.fmtNum(d.sleep, 1) : '', 'saat', '#8ea2ff', "O2.logSheet('sleep')")}
                ${cell('Dinlenik nabız', d.rhr, 'atım/dk', '#ff6b81', 'O2.moreLogsSheet()')}${cell('Kilo', d.weight ? O2.fmtNum(d.weight, 1) : '', 'kg', '#e6c374', "O2.logSheet('weight')")}${cell('Seans', d.sessions.length, 'antrenman', '#f5f5f7')}
            </div>
            ${d.hours && d.hours.some(Boolean) ? hourBars(d.hours) : ''}
            ${d.sessions.length ? `<div class="o2-section-head"><h3>Antrenmanlar</h3></div><div class="o2-card" style="padding:4px 16px"><div class="o2-list">${d.sessions.map(s => `<div class="o2-row is-tap" onclick="O2.sessionSheet('${esc(s.id)}')"><div class="o2-row-idx">${I(s.type === 'cardio' ? 'run' : 'train')}</div><div class="o2-row-main"><h5>${esc(String(s.title).split(':').pop().trim())}</h5><p>${O2.fmtClock(s.durationSec)}${s.distanceKm ? ` · ${O2.fmtNum(s.distanceKm, 2)} km` : ''} · ${O2.fmtNum(s.kcal)} kcal</p></div>${I('chev')}</div>`).join('')}</div></div>` : ''}
            <div class="o2-section-head"><h3>Eğilim</h3><button class="o2-link" onclick="O2.moveSpan()">${view.span === 7 ? 'Son 7 gün' : 'Son 30 gün'}</button></div>
            <div class="o2-chips o2-mv-tabs">${Object.entries(METRICS).map(([k, m]) => `<button class="o2-chip ${k === view.metric ? 'active' : ''}" style="--c:${m[1]}" onclick="O2.moveMetric('${k}')">${m[0]}</button>`).join('')}</div>
            <div class="o2-card" style="margin-top:12px">${chart()}</div>
            <p class="o2-mv-src">${d.est ? 'Kalori, yürüyüş ve antrenmanlarından tahmin edildi; Kestirmeler\'den aktif kalori gelirse Apple Fitness\'taki değer kullanılır. ' : ''}Adım, mesafe, kat ve yürüme süresi telefonun sayacından, salon seansları Olympus'tan gelir.</p>
            <div class="o2-grid-2"><button class="o2-btn o2-btn-ghost" onclick="O2.moveGoalSheet()">Hedefler</button><button class="o2-btn o2-btn-ghost" onclick="O2.healthSheet()">Veri kaynağı</button></div>`;
    }
    O2.moveSheet = (day) => {
        view.day = day || O2.dayKey();
        O2.sheet('Hareket', `<div class="o2-mv-days" id="o2-mv-days"></div><div id="o2-mv-body"></div>`);
        paint();
        if (O2.iosSyncMove) O2.iosSyncMove().then(n => { if (n && document.getElementById('o2-mv-body')) paint(); });
    };
    function paint() {
        const b = document.getElementById('o2-mv-body'), h = document.getElementById('o2-mv-days');
        if (!b) return;
        h.innerHTML = Array.from({ length: 7 }, (_, i) => keyAt(6 - i)).map(k => `<button class="${k === view.day ? 'on' : ''}" onclick="O2.movePick('${k}')"><small>${O2.parseDate(k).toLocaleDateString('tr-TR', { weekday: 'short' })}</small>${rings(O2.moveDay(k), 34)}</button>`).join('');
        const tabs = b.querySelector('.o2-mv-tabs'), x = tabs ? tabs.scrollLeft : 0;
        b.innerHTML = body();
        b.querySelector('.o2-mv-tabs').scrollLeft = x;
    }
    O2.movePick = (k) => { view.day = k; O2.haptic(8); paint(); };
    O2.moveMetric = (m) => { view.metric = m; O2.haptic(8); paint(); };
    O2.moveSpan = () => { view.span = view.span === 7 ? 30 : 7; paint(); };
    O2.moveGoalSheet = () => {
        const g = O2.moveGoals(), f = (id, l, v, s) => `<div class="o2-field"><label for="${id}">${l}</label><input class="o2-input" type="number" inputmode="numeric" id="${id}" value="${v}" min="${s}" step="${s}"></div>`;
        O2.sheet('Günlük hedefler', `${f('o2-mg-k', 'Hareket (kcal)', g.kcal, 10)}${f('o2-mg-m', 'Egzersiz (dakika)', g.min, 5)}${f('o2-mg-s', 'Adım', g.steps, 500)}<button class="o2-btn o2-btn-gold o2-btn-block" style="margin-top:16px" onclick="O2.moveGoalSave()">Kaydet</button>`);
    };
    O2.moveGoalSave = () => {
        const v = (id, lo, hi) => O2.clamp(parseInt(document.getElementById(id).value) || lo, lo, hi);
        LS.set('oly2_move_goals', { kcal: v('o2-mg-k', 50, 5000), min: v('o2-mg-m', 5, 300), steps: v('o2-mg-s', 500, 60000) });
        O2.render();
        O2.moveSheet(view.day);
    };
})();
