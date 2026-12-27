// Olympus — Huawei saat uygulamasından (saat/) gelen kayıtlar.
// Saat bir karekod gösterir: olympus://saat?v=1&w=<yyyyaagg>.<ml>&s=<faz+gün>.<başlangıç dk, 36'lık>.<süre dk>.<hareket başına set>_…
// iPhone kamerası okuyunca uygulama açılır; kayıt ancak kullanıcı onaylayınca yazılır.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS;
    const esc = (v) => escapeHTML(v);
    let pending = null;

    function parse(url) {
        const m = String(url).match(/^olympus:\/\/saat\/?\?(.+)$/);
        if (!m) return null;
        const q = new URLSearchParams(m[1]);
        if (q.get('v') !== '1') return null;
        const out = { sessions: [], water: null };
        const w = /^(\d{4})(\d{2})(\d{2})\.(\d{1,5})$/.exec(q.get('w') || '');
        if (w && +w[4] <= 15000) out.water = { day: `${w[1]}-${w[2]}-${w[3]}`, ml: +w[4] };
        (q.get('s') || '').split('_').slice(0, 4).forEach(row => {
            const r = /^([1-3])([1-9])\.([0-9a-z]{5,6})\.(\d{1,3})\.([0-9a-z]{1,16})$/.exec(row);
            if (!r) return;
            const day = ((O2.programs().find(p => p.id === 'p' + r[1]) || (typeof programData !== 'undefined' && { days: programData['p' + r[1]] }) || {}).days || [])[+r[2] - 1];
            const startedAt = parseInt(r[3], 36) * 60000;
            if (!day || !(day.ex || []).length || startedAt > Date.now() + 36e5 || startedAt < Date.now() - 60 * 864e5) return;
            const counts = [...r[5]].map(c => parseInt(c, 36));
            const ex = day.ex.map((e, i) => ({ name: e.name, n: O2.clamp(counts[i] || 0, 0, 20) })).filter(e => e.n);
            if (ex.length) out.sessions.push({ id: 'saat-' + r[3], startedAt, min: Math.max(1, +r[4]), title: day.title, programId: 'p' + r[1], ex });
        });
        return out;
    }

    const newOnes = (p) => p.sessions.filter(s => !O2.sessions().some(x => x.id === s.id));
    // Saat, günün toplam suyunu verir; daha önce aktarılan kısım tekrar eklenmez
    const newWater = (p) => {
        if (!p.water || p.water.day !== O2.dayKey()) return 0;
        const last = LS.get('oly2_watch_water', null);
        return Math.max(0, p.water.ml - (last && last.day === p.water.day ? last.ml : 0));
    };

    O2.watchImport = (url) => {
        const p = parse(url);
        if (!p) { O2.toast('Bu karekod Olympus saatinden değil', 'bolt'); return; }
        if (typeof O2.open === 'function' && document.getElementById('oly2-screen').classList.contains('hidden')) O2.open();
        const list = newOnes(p), ml = newWater(p);
        if (!list.length && !ml) { O2.toast('Saatteki her şey zaten kayıtlı', 'check'); return; }
        pending = p;
        O2.sheet('Saatten gelenler', `
            <div class="o2-card" style="padding:4px 16px"><div class="o2-list">
                ${list.map(s => `<div class="o2-row"><div class="o2-row-idx">${O2.icon('train')}</div><div class="o2-row-main"><h5>${esc(String(s.title).split(':').pop().trim())}</h5><p>${new Date(s.startedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} · ${s.min} dk · ${s.ex.reduce((a, e) => a + e.n, 0)} set</p></div></div>`).join('')}
                ${ml ? `<div class="o2-row"><div class="o2-row-idx">${O2.icon('drop')}</div><div class="o2-row-main"><h5>${O2.fmtNum(ml)} ml su</h5><p>Bugünkü toplamına eklenecek</p></div></div>` : ''}
            </div></div>
            <button class="o2-btn o2-btn-gold o2-btn-block" style="margin-top:16px" onclick="O2.watchSave()">Kaydet</button>`);
    };

    O2.watchSave = () => {
        const p = pending;
        pending = null;
        if (!p) return;
        const list = newOnes(p), ml = newWater(p);
        list.forEach(s => {
            const end = new Date(s.startedAt + s.min * 60000);
            const rec = {
                id: s.id, src: 'watch', title: s.title, programId: s.programId, dayKey: O2.dayKey(end), startedAt: s.startedAt, endedAt: end.getTime(),
                durationSec: s.min * 60, volume: 0, setCount: s.ex.reduce((a, e) => a + e.n, 0), kcal: Math.round(s.min * 6.5),
                muscles: [...new Set(s.ex.map(e => O2.muscleOf(e.name)))], rating: null, prs: [],
                // Saat ağırlık sormaz; boş set listesi, son kullandığın ağırlık önerilerini bozmaz
                note: 'Saatten: ' + s.ex.map(e => `${e.name} ${e.n} set`).join(', '),
                exercises: s.ex.map(e => ({ name: e.name, muscle: O2.muscleOf(e.name), sets: [] }))
            };
            O2.saveSessions([...O2.sessions(), rec].sort((a, b) => (a.endedAt || 0) - (b.endedAt || 0)));
            O2.writeLegacySession(rec, end);
        });
        if (ml) O2.addWater(ml);
        if (p.water && p.water.day === O2.dayKey()) LS.set('oly2_watch_water', p.water);
        if (O2.cloudSave) O2.cloudSave();
        if (O2.refreshNotifications) O2.refreshNotifications();
        O2.closeSheet();
        O2.render();
        O2.toast('Saat kayıtları eklendi', 'check');
    };

    // Bağlantı, giriş tamamlanıp ana ekran açılana kadar bekletilir
    let waiting = null, timer = null;
    function receive(url) {
        if (!/^olympus:/.test(url || '') || url === waiting) return;
        waiting = url;
        clearInterval(timer);
        const began = Date.now();
        timer = setInterval(() => {
            const ready = typeof auth !== 'undefined' && auth.currentUser && ['loading-screen', 'login-screen'].every(id => { const e = document.getElementById(id); return !e || e.classList.contains('hidden') || getComputedStyle(e).display === 'none'; });
            if (!ready && Date.now() - began < 5 * 60000) return;
            clearInterval(timer);
            const u = waiting;
            waiting = null;
            if (!ready) return;
            const go = /^olympus:\/\/git\/?\?x=(\w+)$/.exec(u); // iPhone widget'ları
            if (go) { if (O2.iosGo) O2.iosGo(go[1]); } else O2.watchImport(u);
        }, 700);
    }
    document.addEventListener('DOMContentLoaded', () => {
        const App = O2.isIOSApp && O2.isIOSApp() && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
        if (!App) return;
        App.addListener('appUrlOpen', (e) => receive(e && e.url));
        App.getLaunchUrl().then(r => r && receive(r.url)).catch(() => { });
    });
})();
