// Kardiyo ölçerinin JavaScript ve Swift sürümlerini aynı yapay koşularla çalıştırır. Kullanım: node takip-deneme.js [veri]
// "veri" verilirse satırları yazar; scripts/takip-deneme.swift aynı satırları okuyup aynı çıktıyı üretmelidir.
require('../js/68-kardiyo-olcer.js');
const { TrackMeter, TrackCoach } = globalThis.O2;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
function run({ sec, v, acc, doppler, gap, pause, steps, climb }) {
    const rows = [], t0 = 1000;
    let y = 0, ped = 0;
    for (let i = 0; i <= sec; i++) {
        const t = t0 + i;
        if (pause && i === pause[0]) rows.push([t, 1]);
        if (pause && i === pause[1]) rows.push([t, 2]);
        const still = pause && i > pause[0] && i < pause[1];
        const now = still ? 0 : v * (1 + .2 * Math.sin(i / 30));
        y += now; ped += now;
        if (steps && i % 3 === 0) rows.push([t, 3, Math.round(ped / .8), ped, 140, 165]);
        if (gap && i > gap[0] && i < gap[1]) continue;
        rows.push([t, 0, 39.9 + (y + rnd() * acc) / 111194.93, 32.85 + rnd() * acc / 85300, acc, 900, 20, doppler ? Math.max(0, now + rnd() * .2) : -1, doppler ? .4 : -1, climb ? 900 + 20 * Math.sin(i / 100) : -9999, 150, 165]);
    }
    return { rows, true: y };
}
const cases = {
    kosu: [run({ sec: 1500, v: 3, acc: 6, doppler: true, climb: true }), 12, { type: 'distance', value: 4000 }, Array.from({ length: 60 }, (_, i) => (i + 1) * 34)],
    yuruyus: [run({ sec: 1800, v: 1.35, acc: 8, doppler: true, steps: true }), 5, { type: 'time', value: 1500 }, []],
    hizsiz: [run({ sec: 1200, v: 2.6, acc: 9, doppler: false }), 12, null, []],
    tunel: [run({ sec: 900, v: 2.8, acc: 6, doppler: true, gap: [300, 420], steps: true }), 12, null, []],
    bosluk: [run({ sec: 900, v: 2.8, acc: 6, doppler: true, gap: [300, 420] }), 12, null, []],
    duraklat: [run({ sec: 900, v: 2.5, acc: 6, doppler: true, pause: [200, 400] }), 12, { type: 'interval', work: 60, rest: 30, reps: 5 }, []],
    salon: [{ rows: run({ sec: 600, v: 2.4, acc: 90, doppler: false, steps: true }).rows, true: 0 }, 12, null, []]
};
if (process.argv[2] === 'veri') console.log(JSON.stringify(Object.entries(cases).map(([name, [r, max, goal, ghost]]) => ({ name, max, goal: goal ? [goal.type === 'distance' ? 1 : goal.type === 'time' ? 2 : 3, goal.value || goal.work, goal.rest || 0, goal.reps || 0] : [0, 0, 0, 0], ghost, rows: r.rows }))));
else Object.entries(cases).forEach(([name, [r, max, goal, ghost]]) => {
    const m = new TrackMeter(1000, max), c = new TrackCoach(goal, ghost), said = [];
    r.rows.forEach(x => { m.add(x); said.push(...c.cues(m.meters, m.clock(x[0]), m.splits)); });
    console.log(`${name} ${m.meters.toFixed(1)} ${m.moving.toFixed(0)} ${m.clock(m.lastTime).toFixed(0)} ${m.climb.toFixed(1)} ${m.descent.toFixed(1)} ${m.speed.toFixed(2)} ${m.lat.toFixed(6)} ${m.lon.toFixed(6)} [${m.splits.map(s => s.toFixed(1)).join(',')}] ${said.join('|')}`);
    if (process.argv[2] === 'hata') console.error(name, 'gerçek', r.true.toFixed(0), 'sapma %' + ((m.meters / r.true - 1) * 100).toFixed(1));
});
