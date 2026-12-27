// Yalnızca bulut denemesi için: derlenmiş uygulamanın sayfasına, iPhone özelliklerini sırayla çağıran bir betik ekler.
const fs = require('fs');
const page = process.argv[2];
const test = () => document.addEventListener('DOMContentLoaded', () => setTimeout(async () => {
    const log = (k, v) => console.log('DENEME ' + k + ' ' + JSON.stringify(v));
    const N = Capacitor.Plugins.OlympusNative, wait = (ms) => new Promise(r => setTimeout(r, ms));
    try {
        ['loading-screen', 'login-screen'].forEach(id => { const e = document.getElementById(id); e.classList.add('hidden'); e.style.display = 'none'; });
        O2.cloudSave = () => { }; O2.open();
        log('kutu', await N.takeInbox());
        navigator.vibrate([10, 20, 10]);
        const o = [0, 1, 2, 3].find(i => !O2.dayPlan(i).isRest);
        O2.startSession(o);
        await wait(500);
        const S = O2.activeSession();
log('canli', await N.showWorkout({ title: 'İtme (Push)', exercise: 'Bench Press', setNo: 2, setCount: 4, load: '82,5 kg × 8', done: 5, total: 28, restSec: 90, startedAt: S.startedAt, restStart: Date.now(), restUntil: Date.now() + 25000, next: 'Incline DB Press', nextSets: 4, nextLoad: '30 kg × 10' }));
        // Eklentiyi arayüzü atlayarak ölç: her satır, son sorgudan beri gelen ham noktalar
        let all = [], tur = 0;
        const al = async (ad) => { const r = await N.takePoints(); all.push(...r.points); log('konum ' + ad, { yeni: r.points.length, toplam: all.length, hata: r.error, red: r.denied, son: r.points.slice(-1)[0] || null }); };
        await N.sprintArm(); await N.sprintStart({ target: 400, factor: 1, start: Date.now() }); log('mesafe', await N.sprintState()); await N.sprintStop();
        log('adim', await N.steps({ days: 7 }));
        let sozler = 0; N.addListener('spoken', () => sozler++);
        await N.speakQueue({ items: [{ text: 'Bir', after: 1 }, { text: 'İki', after: 1 }, { text: 'Üç', after: 1 }] });
        setTimeout(() => log('ses', sozler), 15000);
        await N.probe();
        await N.startTrack({ title: 'Koşu', symbol: 'figure.run', speed: false });
        log('takip', 'basladi');
        for (; tur < 5; tur++) { await wait(5000); await al('on' + tur); log('ayarlar', await N.probe()); }
        document.addEventListener('visibilitychange', async () => {
            if (document.hidden) return log('arkaya gecti', all.length);
            await al('arkadan donus'); log('ayarlar', await N.probe());
            const t = all.map(p => p.t / 1000);
            log('bosluk', { enUzun: Math.round(Math.max(0, ...t.slice(1).map((x, i) => x - t[i]))), sure: Math.round(t[t.length - 1] - t[0]) });
        });
        log('hazir', 1);
    } catch (e) { log('HATA', String(e && e.stack || e)); }
}, 9000));
fs.appendFileSync(page, `\n<script>(${test})()</script>\n`);
