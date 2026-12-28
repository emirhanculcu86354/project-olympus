"""data/sorular-*.txt → js/67-olympus2-sorular-kaynakli.js
Her sorunun alıntısı kaynağın metninde aranır; bulunamayan soru varsa dosya yazılmaz.
Kullanım: python3 scripts/sorular-kur.py <kanun metinleri klasörü> <Vikipedi metinleri klasörü>
(kanun: <no>.txt, mevzuat.gov.tr PDF'inin metni; Vikipedi: <Sayfa_adı>.txt)"""
import glob, json, os, re, sys, urllib.parse
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LAW = {'2709': 'Anayasa', '5237': 'Türk Ceza Kanunu', '5271': 'Ceza Muhakemesi Kanunu', '5326': 'Kabahatler Kanunu', '211': 'TSK İç Hizmet Kanunu', '926': 'TSK Personel Kanunu', '1632': 'Askerî Ceza Kanunu', '6413': 'TSK Disiplin Kanunu', '3269': 'Uzman Erbaş Kanunu', '6191': 'Sözleşmeli Erbaş ve Er Kanunu', '2803': 'Jandarma Kanunu', '2692': 'Sahil Güvenlik Komutanlığı Kanunu', '7068': 'Genel Kolluk Disiplin Kanunu', '2559': 'PVSK', '3201': 'Emniyet Teşkilatı Kanunu', '6284': '6284 sayılı Kanun', '2911': 'Toplantı ve Gösteri Yürüyüşleri Kanunu', '6136': '6136 sayılı Kanun', '4483': '4483 sayılı Kanun', '2918': 'Karayolları Trafik Kanunu', '7179': 'Askeralma Kanunu', '2893': 'Türk Bayrağı Kanunu', '5442': 'İl İdaresi Kanunu', '3713': 'Terörle Mücadele Kanunu', '657': 'Devlet Memurları Kanunu', '4982': 'Bilgi Edinme Hakkı Kanunu', '6698': 'KVKK'}
TERTIP = {'211': 4, '2559': 3, '3201': 3, '5442': 3, '6136': 3, '1632': 3}
norm = lambda s: re.sub(r'[^a-zçğıöşü0-9]+', ' ', s.replace('İ', 'i').replace('I', 'ı').lower().translate(str.maketrans('âîû', 'aiu'))).strip()
cache = {}
def text(path):
    if path not in cache: cache[path] = norm(open(path, encoding='utf-8').read()) if os.path.exists(path) else None
    return cache[path]
def main(laws, wiki):
    out, bad, seen = {}, [], set()
    for f in sorted(glob.glob(os.path.join(ROOT, 'data/sorular-*.txt'))):
        for n, line in enumerate(open(f, encoding='utf-8'), 1):
            line = line.strip()
            if not line or line[0] == '#': continue
            p = line.split('|')
            if len(p) != 6: bad.append(f'{f}:{n} alan sayısı {len(p)}'); continue
            group, cat, q, a, src, quote = p
            kind, ref = src.split(':', 1)
            body = text(os.path.join(wiki, re.sub(r'\W+', '_', ref) + '.txt')) if kind == 'W' else text(os.path.join(laws, kind + '.txt'))
            if body is None: bad.append(f'{n} kaynak metni yok: {src}'); continue
            if norm(quote) not in body: bad.append(f'{n} alıntı bulunamadı: {src} "{quote[:70]}"'); continue
            if q in seen: bad.append(f'{n} tekrar: {q}'); continue
            seen.add(q)
            label, url = (f'Vikipedi, {ref}', 'https://tr.wikipedia.org/wiki/' + urllib.parse.quote(ref.replace(' ', '_'))) if kind == 'W' else (f'{LAW[kind]} md. {ref}', f'https://www.mevzuat.gov.tr/MevzuatMetin/1.{TERTIP.get(kind, 5)}.{kind}.pdf')
            out.setdefault(group, []).append([cat, q, a, label, url])
    print('\n'.join(bad)); print({k: len(v) for k, v in out.items()}, 'toplam', sum(map(len, out.values())), 'hatalı', len(bad))
    if bad: sys.exit(1)
    rows = ',\n'.join(f'        {k}: [\n' + ',\n'.join('            ' + json.dumps(r, ensure_ascii=False) for r in v) + '\n        ]' for k, v in out.items())
    open(os.path.join(ROOT, 'js/67-olympus2-sorular-kaynakli.js'), 'w', encoding='utf-8').write('''// Otomatik üretildi: python3 scripts/sorular-kur.py — elle değiştirme, data/sorular-*.txt dosyalarını düzenle
// Biçim: [konu, soru, cevap, kaynak adı, kaynak adresi]. 'kolluk' grubu hem jandarmaya hem polise gösterilir.
(function () {
    const O2 = window.O2 = window.O2 || {};
    if (!O2.INTERVIEW) return;
    const SRC = {
''' + rows + '''
    };
    const base = O2.INTERVIEW.cards;
    O2.INTERVIEW.cards = (branch, track) => {
        const list = base(branch, track), seen = new Set(list.map(c => c.q));
        [branch, ...(branch === 'tsk' ? [] : ['kolluk']), 'common'].forEach(key => (SRC[key] || []).forEach(([cat, q, a, src, url]) => {
            if (seen.has(q)) return;
            seen.add(q);
            list.push({ cat, q, a, reported: false, tip: '', own: false, src, url });
        }));
        return list;
    };
    // Cevabın altındaki kaynak bağlantısı
    O2.srcLine = (q) => q.src ? `<p class="o2-acad-src">Kaynak: <a href="${q.url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${escapeHTML(q.src)}</a></p>` : '';
    O2.INTERVIEW.sourcedCount = Object.values(SRC).reduce((n, l) => n + l.length, 0);
})();
''')
main(*sys.argv[1:3])
