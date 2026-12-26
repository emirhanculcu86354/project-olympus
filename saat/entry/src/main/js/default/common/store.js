// Saat belleği. Değerler küçük tutulur (sınır 128 karakter).
import storage from '@system.storage';

export function load(key, def, cb) {
    storage.get({
        key: key, default: def,
        success: function (v) { cb(v === undefined || v === null || v === '' ? def : v); },
        fail: function () { cb(def); }
    });
}
export function save(key, value) {
    storage.set({ key: key, value: String(value) });
}
export function pad(n) { return n < 10 ? '0' + n : '' + n; }
export function dayKey() {
    var d = new Date();
    return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}
// "yyyyaagg" → gün numarası (saat farkından etkilenmez)
export function dayNo(k) {
    return Math.round(Date.UTC(+k.substr(0, 4), +k.substr(4, 2) - 1, +k.substr(6, 2)) / 86400000);
}
export function parseDay(str) {
    var p = str.split(';'), ex = [], i, a;
    for (i = 1; i < p.length; i++) {
        a = p[i].split('|');
        ex.push({ n: a[0], s: parseInt(a[1], 10), t: a[2] });
    }
    return { name: p[0], ex: ex };
}
