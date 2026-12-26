// Yalnızca bulut denemesi için: derlenmiş uygulamanın sayfasına, iPhone özelliklerini sırayla çağıran bir betik ekler.
const fs = require('fs');
const page = process.argv[2];
const test = () => window.addEventListener('load', () => setTimeout(async () => {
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
        S.exercises[0].sets[0].done = true; S.rest = { until: Date.now() + 90000, total: 90 };
        O2.onSession(S);
        log('canli', await N.showWorkout({ title: 'İtme', exercise: S.exercises[0].name, detail: 'Set 2/4', done: 1, total: 28, startedAt: S.startedAt, restUntil: S.rest.until }));
        let n = 0; const times = [];
        O2.nativeTrack.start(p => { n++; times.push(Math.round(p.timestamp / 1000)); }, e => log('konum hatasi', e));
        await wait(6000);
        log('konum on plan', n);
        document.addEventListener('visibilitychange', async () => {
            if (document.hidden) { window.__n = n; return; }
            await wait(3000);
            const gaps = times.slice(1).map((t, i) => t - times[i]);
            log('konum arka plandan sonra', { once: window.__n, sonra: n, enUzunBosluk: Math.max(...gaps) });
        });
    } catch (e) { log('HATA', String(e && e.stack || e)); }
}, 6000));
fs.appendFileSync(page, `\n<script>(${test})()</script>\n`);
