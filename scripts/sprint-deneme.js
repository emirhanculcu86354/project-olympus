// js/61'deki mesafe ölçeri bilinen bir koşuyla dener; Swift sürümü (sprint-deneme.swift) aynı satırı basmalıdır.
const fs = require('fs'), path = require('path'), vm = require('vm');
const box = { window: {}, document: { getElementById: () => null } }; box.window.O2 = {}; vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/61-mesafe-kosusu.js'), 'utf8'), box);
const Meter = box.window.O2.SprintMeter;
console.log([[400, 5, 1], [400, 4.7, .98], [1000, 3.6, 1]].map(([target, speed, factor]) => {
    const m = new Meter(target, factor, 2.3); let x = 0;
    for (let t = 0; t < 600; t++) {
        const v = t < 3 ? 0 : t < 6 ? speed * (t - 2) / 4 : speed + Math.sin(t) * .2;
        x += v;
        m.add({ t, lat: 39.92 + x / 111195, lon: 32.85, acc: 6, speed: t % 50 === 7 ? -1 : v, speedAcc: .3 });
        if (m.finish !== null) break;
    }
    return `${m.finish.toFixed(2)} ${m.meters.toFixed(1)} ${m.splits.length} ${m.splits[0].toFixed(2)}`;
}).join(' | '));
