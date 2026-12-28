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
        // İkinci açılış: zorla kapatılan kayıt geri gelmeli
        const old = await N.trackState({ from: 0 });
        if (old.active) { await wait(2500); const R = O2.runDebug(); log('kurtarma', { satir: old.count, metre: Math.round(old.meters), duraklatildi: old.paused, canli: old.activities, ekran: O2.isCardioOpen(), web: R && Math.round(R.meter.meters) }); return; }
        navigator.vibrate([10, 20, 10]);
        const o = [0, 1, 2, 3].find(i => !O2.dayPlan(i).isRest);
        O2.startSession(o);
        await wait(500);
        const S = O2.activeSession();
log('canli', await N.showWorkout({ title: 'İtme (Push)', exercise: 'Bench Press', setNo: 2, setCount: 4, load: '82,5 kg × 8', done: 5, total: 28, restSec: 90, startedAt: S.startedAt, restStart: Date.now(), restUntil: Date.now() + 25000, next: 'Incline DB Press', nextSets: 4, nextLoad: '30 kg × 10' }));
        await N.sprintArm(); await N.sprintStart({ target: 400, factor: 1, start: Date.now() }); log('mesafe', await N.sprintState()); await N.sprintStop();
        log('adim', await N.steps({ days: 7 }));
        let sozler = 0; N.addListener('spoken', () => sozler++);
        await N.speakQueue({ items: [{ text: 'Bir', after: 1 }, { text: 'İki', after: 1 }, { text: 'Üç', after: 1 }] });
        setTimeout(() => log('ses', sozler), 15000);
        // Kardiyo: 90 yapay GPS noktası gerçek yoldan geçer (ikinci noktada çökme hatası böyle yakalanır)
        await N.endWorkout();
        const t0 = Date.now(), ghost = Array.from({ length: 30 }, (_, i) => (i + 1) * 40);
        localStorage.oly2_cardio = JSON.stringify({ kind: 'run', type: 'distance', km: 5, voice: true });
        await N.startTrack({ id: 'o2c_deneme', kind: 'run', title: 'Koşu', symbol: 'figure.run', speed: false, voice: true, max: 12, start: t0, goal: [1, 5000, 0, 0], ghost });
        log('takip', 'basladi');
        for (let i = 0; i < 90; i++) { const a = i / 40; await N.trackFeed({ points: [[t0 + i * 1000, 39.92 + Math.sin(a) * .0012, 32.854 + (1 - Math.cos(a)) * .0016, 5, 3.1]] }); if (i % 30 === 0) await wait(300); }
        const s = await N.trackState({ from: 0 });
        log('kardiyo', { satir: s.count, metre: Math.round(s.meters), nabiz: s.pulseState, canli: s.activities });
        await N.pauseTrack({ paused: true }); log('duraklat', (await N.trackState({ from: 1e9 })).paused); await N.pauseTrack({ paused: false });
        await O2.runRestore(); O2.runOpen(); await wait(6000);
        log('ekran', { acik: O2.isCardioOpen(), webgl: !!document.querySelector('.maplibregl-canvas'), harita: document.getElementById('rn-map').classList.contains('acik'), yazi: document.getElementById('rn-hud').innerText.replace(/\s+/g, ' ').slice(0, 120) });
        document.addEventListener('visibilitychange', async () => { if (document.hidden) return log('arkaya gecti', 1); log('bosluk', { satir: (await N.trackState({ from: 1e9 })).count }); });
        log('hazir', 1);
    } catch (e) { log('HATA', String(e && e.stack || e)); }
}, 9000));
fs.appendFileSync(page, `\n<script>(${test})()</script>\n`);
