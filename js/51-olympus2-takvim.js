// Olympus Akademi — Başvuru ve mülakat takvimi: geçmiş dönemler, açıklanan tarihler ve geçmişe dayalı tahmin
// Veri: data/sinav-takvimi.json. Tarih eklemek için ilgili dönemin events listesine { k, start, end, src } yazmak yeterli.
//   base: dönemin sayıldığı yıl. Tahmin, geçmiş dönemlerin 1 Ocak'a göre gün farkının ortalamasıdır.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const I = (n, c) => O2.icon(n, c);
    const esc = (v) => escapeHTML(v);
    const DAY = 864e5;
    const LIVE = 'https://emirhanculcu86354.github.io/project-olympus/data/sinav-takvimi.json';
    const STAGES = { apply: 'Başvuru', written: 'Yazılı sınav', pre: 'Ön sonuç', fitness: 'Fiziki test', interview: 'Mülakat', result: 'Sonuç' };

    let data = null, failed = false, loading = false;
    async function load() {
        if (loading) return;
        loading = true; failed = false;
        const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.json(); };
        try {
            // Android uygulamasında dosya pakete gömülüdür: güncel takvim için önce canlı siteye bakılır
            const native = typeof isNativeApp !== 'undefined' && isNativeApp;
            data = native ? await get(LIVE).catch(() => get('data/sinav-takvimi.json')) : await get('data/sinav-takvimi.json');
        } catch (e) { failed = true; }
        loading = false;
        if (O2.ui.tab === 'academy') O2.render();
    }
    O2.reloadExamCalendar = () => { failed = false; load(); if (O2.ui.tab === 'academy') O2.render(); };
    O2.examCalendarReady = async () => { if (!data) await load(); return !!data; };

    const at = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
    const offset = (iso, base) => Math.round((at(iso) - new Date(base, 0, 1)) / DAY);
    const today = () => O2.startOfDay();
    const left = (d) => Math.round((O2.startOfDay(d) - today()) / DAY);

    // Bir dönemde açıklanmamış aşama için geçmiş dönemlerden tahmin
    function estimate(program, cycle, k) {
        const past = program.cycles.filter(c => c.base < cycle.base)
            .map(c => ({ c, e: c.events.find(e => e.k === k) })).filter(x => x.e && (x.e.start || (k === 'interview' && x.e.end)));
        if (!past.length) return null;
        const days = past.map(x => offset(x.e.start || x.e.end, x.c.base));
        const make = (n) => new Date(cycle.base, 0, 1 + n);
        let start = make(Math.round(days.reduce((a, b) => a + b, 0) / days.length)), used = past;
        // Ortalama geçtiyse ve hâlâ duyuru yoksa en geç gerçekleşen dönem esas alınır
        if (left(start) < 0) { const i = days.indexOf(Math.max(...days)); start = make(days[i]); used = [past[i]]; }
        return { k, start, est: true, late: left(start) < 0, basis: used.map(x => x.c.name) };
    }

    // Programın bütün aşamaları (geçmiş + açıklanan + tahmini), kronolojik
    function timeline(program) {
        const out = [];
        const last = program.cycles[program.cycles.length - 1];
        program.cycles.forEach(c => {
            c.events.forEach(e => out.push({ ...e, start: at(e.start || e.end), end: e.end ? at(e.end) : null, only: !e.start, cycle: c.name, program }));
            if (c !== last) return;
            ['apply', 'fitness', 'interview', 'result'].forEach(k => {
                if (c.events.some(e => e.k === k)) return;
                const est = estimate(program, c, k);
                if (est) out.push({ ...est, end: null, cycle: c.name, program });
            });
        });
        return out.sort((a, b) => a.start - b.start);
    }

    const programsOf = (branch) => data ? data.programs.filter(p => p.branch === branch) : [];
    const programOf = (st) => programsOf(st.branch).find(p => p.track === O2.acad.trackOf(st).id) || null;

    // Aşamanın hedef günü ('fitness' | 'interview'): kullanıcının girdiği tarih, yoksa açıklanan tarih, yoksa tahmin
    O2.examTarget = (k) => {
        const st = O2.acad.state();
        const mine = st.dates[k] ? O2.acad.daysLeft(st.dates[k]) : null;
        if (mine !== null && mine >= 0) return { date: O2.parseDate(st.dates[k]), left: mine, est: false, source: 'Senin girdiğin tarih' };
        const p = programOf(st);
        const next = p && timeline(p).find(e => e.k === k && !e.late && left(e.end || e.start) >= 0);
        if (!next) return null;
        return { date: next.start, left: Math.max(0, left(next.start)), est: !!next.est, cycle: next.cycle, source: next.est ? `Tahmin: ${next.basis.join(' ve ')} döneminin tarihlerine göre` : 'Açıklanan tarih' };
    };
    O2.interviewTarget = () => O2.examTarget('interview');
    O2.examNextStages = () => {
        const p = data && programOf(O2.acad.state());
        return p ? timeline(p).filter(e => left(e.end || e.start) >= 0).map(e => ({ label: STAGES[e.k], cycle: e.cycle, text: range(e), est: !!e.est })) : [];
    };
    O2.examWeights = () => { const p = data && programOf(O2.acad.state()); return p ? p.weights || '' : ''; };

    const fmt = (d, year = true) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}) });
    function range(e) {
        if (e.est) return `${e.start.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })} ${e.start.getDate() <= 10 ? 'başı' : e.start.getDate() <= 20 ? 'ortası' : 'sonu'}`;
        if (e.approx && e.end && e.start.getDate() === 1 && e.start.getMonth() === e.end.getMonth()) return e.start.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
        if (!e.end || e.only) return fmt(e.start);
        return e.start.getFullYear() !== e.end.getFullYear() ? `${fmt(e.start)} – ${fmt(e.end)}`
            : e.start.getMonth() === e.end.getMonth() ? `${e.start.getDate()}–${fmt(e.end)}` : `${fmt(e.start, false)} – ${fmt(e.end)}`;
    }
    function status(e) {
        const s = left(e.start), f = left(e.end || e.start);
        if (e.late) return ['wait', 'Duyuru bekleniyor'];
        if (f < 0) return ['past', ''];
        if (s <= 0) return ['live', f === 0 ? 'Son gün bugün' : `Sürüyor · ${f} gün kaldı`];
        return [e.est ? 'est' : 'next', `${e.est ? '~' : ''}${s} gün`];
    }

    O2.examCalScope = (all) => { O2.ui.calAll = all; O2.haptic(8); O2.render(); };

    O2.examCalendarHTML = () => {
        const head = (right = '') => `<div class="o2-section-head"><h3>Başvuru ve mülakat takvimi</h3>${right}</div>`;
        if (!data) {
            if (!failed && !loading) setTimeout(load, 0);
            return `${head()}<div class="o2-card o2-empty">${failed ? 'Takvim yüklenemedi.<br><button class="o2-btn o2-btn-ghost o2-btn-sm" style="margin-top:10px" onclick="O2.reloadExamCalendar()">Tekrar dene</button>' : 'Takvim yükleniyor…'}</div>`;
        }
        const st = O2.acad.state(), br = O2.acad.branchOf(st), tr = O2.acad.trackOf(st), mine = programOf(st);
        const all = !!O2.ui.calAll || !mine;
        const items = (all ? programsOf(st.branch) : [mine]).flatMap(timeline).sort((a, b) => a.start - b.start);
        const past = items.filter(e => status(e)[0] === 'past'), next = items.filter(e => status(e)[0] !== 'past');
        const target = O2.interviewTarget();

        const row = (e) => {
            const [cls, badge] = status(e);
            const tag = e.est ? 'Tahmin' : e.official ? 'Resmi' : 'Basın';
            const info = [all ? `${e.program.name} · ${e.cycle}` : e.cycle, e.est ? `${e.basis.join(' ve ')} baz alındı` : e.note].filter(Boolean).join(' · ');
            return `<div class="o2-tl ${cls}">
                <i></i>
                <div class="o2-tl-main"><small>${range(e)}</small><h5>${STAGES[e.k]}${badge ? `<b>${badge}</b>` : ''}</h5><p>${esc(info)}</p></div>
                ${e.src ? `<a href="${esc(e.src)}" target="_blank" rel="noopener" class="o2-tl-src">${tag} ↗</a>` : `<span class="o2-tl-src">${tag}</span>`}
            </div>`;
        };
        return `
            ${head(mine ? `<button class="o2-link" onclick="O2.examCalScope(${!all})">${all ? `Yalnızca ${esc(tr.name)}` : `Tüm ${esc(br.name)}`}</button>` : '')}
            <div class="o2-card">
                <div class="o2-tl-hero">
                    ${target ? `<strong>${target.left}</strong><div><h4>${target.est ? 'gün · tahmini mülakat' : 'gün · mülakat'}</h4><p>${target.est ? `${fmt(target.date)} civarı` : fmt(target.date)} · ${esc(target.source)}</p></div>`
                        : `<strong>—</strong><div><h4>Mülakat tarihi bilinmiyor</h4><p>${esc(tr.name)} için geçmiş mülakat verisi yok. Tarih açıklanınca Sınav takvimi'nden ekleyebilirsin.</p></div>`}
                </div>
                ${past.length ? `<details class="o2-tl-past"><summary>Geçmiş dönemler (${past.length})</summary>${past.map(row).join('')}</details>` : ''}
                <div class="o2-tl-now"><span>Bugün · ${fmt(new Date())}</span></div>
                ${next.length ? next.map(row).join('') : '<p class="o2-tl-none">Açıklanmış ya da tahmin edilebilen yeni tarih yok.</p>'}
                <p class="o2-tl-foot">Takvim ${fmt(at(data.updated))} tarihinde derlendi. Tahminler kesin değildir; başvuru öncesi <a href="${esc((mine || programsOf(st.branch)[0]).site)}" target="_blank" rel="noopener">resmi siteyi</a> kontrol et.</p>
            </div>`;
    };
})();
