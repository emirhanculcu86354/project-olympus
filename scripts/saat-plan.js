// Saatteki antrenman planını (ve iPhone widget'ındaki gün adlarını) uygulamanın kendi programlarından üretir (js/04 içindeki programData).
// Kullanım: node scripts/saat-plan.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const file = fs.readdirSync(path.join(root, 'js')).map(f => path.join(root, 'js', f)).find(f => /(const|let|var) programData\s*=/.test(fs.readFileSync(f, 'utf8')));
const src = fs.readFileSync(file, 'utf8');
const at = src.search(/(const|let|var) programData\s*=/);
// Nesnenin kapanışına kadar olan parça
let i = src.indexOf('{', at), depth = 0, q = null, end = i;
for (; end < src.length; end++) {
    const c = src[end];
    if (q) { if (c === '\\') end++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) break;
}
const data = vm.runInNewContext('(' + src.slice(i, end + 1) + ')');
const day = (d) => {
    const name = String(d.title).split(':').pop().trim();
    const ex = d.rest ? [] : (d.ex || []).map(e => {
        const m = String(e.scheme).match(/^(\d+)\s*[x×]\s*(.+)$/i);
        return [e.name, m ? m[1] : '1', m ? m[2] : e.scheme].join('|');
    });
    return [name, ...ex].join(';');
};
const out = ['p1', 'p2', 'p3'].map(p => data[p].map(day));
out.flat().forEach(s => { if (/[^\x20-\x7eçğıöşüÇĞİÖŞÜ]/.test(s)) throw new Error('Saatte gösterilemeyen karakter: ' + s); });
const dest = path.join(root, 'saat/entry/src/main/js/default/common/plan.js');
fs.writeFileSync(dest, `// Otomatik üretildi: node scripts/saat-plan.js\n// Gün: "ad;hareket|set|hedef;…" (hareket yoksa dinlenme günü)\nexport var PLAN = ${JSON.stringify(out, null, 1)};\n`);
// iPhone widget'ı yalnızca gün adlarını gösterir
fs.writeFileSync(path.join(root, 'ios/App/OlympusWidget/Plan.swift'), `// Otomatik üretildi: node scripts/saat-plan.js\nlet workoutPlan: [[String]] = ${JSON.stringify(out.map(p => p.map(d => d.split(';')[0])), null, 4)}\n`);
console.log(`saat planı: ${out.map(p => p.length).join('+')} gün, ${fs.statSync(dest).size} bayt`);
