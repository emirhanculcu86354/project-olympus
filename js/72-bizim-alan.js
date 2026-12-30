// Olympus — Bizim Alanımız: iki şehrin üstündeki aynı gökyüzü, mektuplar, anılar, özel günler (Dilala modu)
// Eski anahtarlar korunur: dilala_reunion_from/to/date, dilala_letter_date/index. Yeniler: dilala_letters, dilala_letter_log, dilala_days, dilala_anilar, dilala_foto_<id>.
// Hazır mektuplar js/16 (loveLetters), hazır anılar js/17 (dilalaMemories), hazır günler js/03 (specialDates).
(function () {
    const O2 = window.O2 = window.O2 || {};
    const esc = (v) => escapeHTML(v), $ = (id) => document.getElementById(id);
    const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
    const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { say('Telefonda yer kalmadı, kaydedilemedi'); return false; } };
    const buzz = (p) => { if (navigator.vibrate) navigator.vibrate(p); };
    const DAY = 864e5, TOGETHER = new Date(2025, 10, 19), MET = new Date(2025, 6, 26);
    const pad = (n) => String(n).padStart(2, '0'), key = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const midnight = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()), daysTo = (d) => Math.round((midnight(d) - midnight()) / DAY);
    const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const long = (d) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), num = (n) => n.toLocaleString('tr-TR');
    const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', PLUS = X.replace('<svg', '<svg style="transform:rotate(45deg)"');

    let el = null, timer = null, sky = null;
    const say = (t) => { const b = $('us-say'); if (!b) return; b.textContent = t; b.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => b.classList.remove('on'), 3200); };

    // ==========================================
    // 🌌 GÖKYÜZÜ: güneşin o anki yüksekliğine göre renklenir; iki şehir arasında ışıktan bir ip
    // ==========================================
    // Türkiye'nin ortası için güneş yüksekliği (derece)
    function sun(d) {
        const r = Math.PI / 180, n = d / DAY - 10957.5, L = (280.46 + .9856474 * n) * r, g = (357.528 + .9856003 * n) * r, l = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, dec = Math.asin(Math.sin(23.44 * r) * Math.sin(l)), ra = Math.atan2(Math.cos(23.44 * r) * Math.sin(l), Math.cos(l));
        const gmst = (18.697374558 + 24.06570982441908 * n) * 15 * r, h = gmst + 33 * r - ra;
        return Math.asin(Math.sin(38.9 * r) * Math.sin(dec) + Math.cos(38.9 * r) * Math.cos(dec) * Math.cos(h)) / r;
    }
    const moon = (d) => ((d / DAY - 10962.76) / 29.530588853 % 1 + 1) % 1; // 0 yeni ay, .5 dolunay
    const TONES = [[-14, ['#060919', '#141338', '#3a2452']], [-6, ['#11153d', '#4a2f68', '#c4627a']], [-1, ['#2a3470', '#a3587f', '#ff9a72']], [6, ['#40589c', '#d58f90', '#ffcb98']], [16, ['#3e6fb4', '#7ba9da', '#f3d3bd']], [40, ['#2f6bb8', '#69a3df', '#c9def0']]];
    const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k)).join(',')})`;
    const tones = (alt) => { let i = 1; while (i < TONES.length - 1 && alt > TONES[i][0]) i++; const [a, A] = TONES[i - 1], [b, B] = TONES[i], k = Math.max(0, Math.min(1, (alt - a) / (b - a))); return A.map((c, j) => mix(c, B[j], k)); };
    function startSky(c) {
        const g = c.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        const stars = Array.from({ length: 150 }, () => [rnd(), rnd() * .62, .4 + rnd() * 1.3, rnd() * 6.28]), lamps = Array.from({ length: 34 }, () => [rnd(), rnd(), rnd() * 6.28]);
        let raf = 0, last = 0, w = 0, h = 0;
        const hill = (x, a, b, f, s) => a + Math.sin(x * f + s) * b + Math.sin(x * f * 2.3 + s * 2) * b * .4;
        function draw(t) {
            const d = Math.min(2, devicePixelRatio || 1);
            if (c.clientWidth !== w || c.clientHeight !== h) { w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; }
            if (!w) return;
            const now = Date.now(), alt = sun(now), [top, mid, low] = tones(alt), night = Math.max(0, Math.min(1, (-alt - 2) / 9)), s = t / 1000;
            g.setTransform(d, 0, 0, d, 0, 0);
            const grad = g.createLinearGradient(0, 0, 0, h * .84); grad.addColorStop(0, top); grad.addColorStop(.58, mid); grad.addColorStop(1, low);
            g.fillStyle = grad; g.fillRect(0, 0, w, h);
            if (night > 0) {
                stars.forEach(([x, y, r, p]) => { g.globalAlpha = night * (.45 + .45 * Math.sin(s * .8 + p)) * (1 - y); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * w, y * h, r, 0, 7); g.fill(); });
                // Ayın o geceki evresi
                const m = moon(now), mx = w * .8, my = h * .2, R = 17; g.globalAlpha = night; g.fillStyle = '#fff3dc'; g.shadowColor = '#ffe9c4'; g.shadowBlur = 34;
                g.beginPath(); g.arc(mx, my, R, -Math.PI / 2, Math.PI / 2, m > .5); const k = Math.cos(m * 2 * Math.PI) * R; g.ellipse(mx, my, Math.abs(k), R, 0, Math.PI / 2, -Math.PI / 2, m < .5 ? k > 0 : k < 0); g.fill(); g.shadowBlur = 0; g.globalAlpha = 1;
            }
            const base = h * .8, far = near(), ax = w * (.13 + .37 * far), bx = w * (.87 - .37 * far);
            // Uzak dağlar, sonra yakın tepeler
            [[base - 26, 17, .012, 1.2, .5], [base + 6, 11, .019, 3.4, .78], [base + 34, 8, .027, .4, 1]].forEach(([a, b, f, p, k]) => { g.fillStyle = mix(k === 1 ? '#120c1a' : '#241a33', '#120c1a', k); g.globalAlpha = k === 1 ? 1 : .55 + k * .35; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, hill(x, a, b, f, p)); g.lineTo(w, h); g.fill(); });
            g.globalAlpha = 1;
            // Şehir ışıkları iki uçta kümelenir
            const glow = .25 + night * .75;
            lamps.forEach(([x, y, p], i) => { const cx = i % 2 ? bx : ax, X = cx + (x - .5) * w * .2, Y = base + 14 + y * 22 + Math.abs(x - .5) * 14; g.globalAlpha = glow * (.55 + .4 * Math.sin(s * 1.3 + p)); g.fillStyle = '#ffd79a'; g.beginPath(); g.arc(X, Y, 1.2, 0, 7); g.fill(); });
            // İp ve üstünde gidip gelen ışık
            const y0 = base + 6, lift = Math.min(h * .2, (bx - ax) * .36), at = (k) => [(1 - k) ** 2 * ax + 2 * k * (1 - k) * (ax + bx) / 2 + k * k * bx, (1 - k) ** 2 * y0 + 2 * k * (1 - k) * (y0 - lift * 2) + k * k * y0];
            if (bx - ax > 6) { g.globalAlpha = .75; g.strokeStyle = '#ffe3c8'; g.lineWidth = 1.3; g.setLineDash([2, 7]); g.lineDashOffset = calm ? 0 : -s * 6; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k <= 1.001; k += .04) { const [x, y] = at(k); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]); }
            const spark = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r * 5); q.addColorStop(0, col); q.addColorStop(.2, col); q.addColorStop(1, 'rgba(255,190,150,0)'); g.globalAlpha = .55; g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 5, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff8ee'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
            spark(ax, y0, 4.5, '#ffc18f'); spark(bx, y0, 4.5, '#ff9fb2');
            if (bx - ax > 40) { const k = calm ? .5 : .5 - .5 * Math.cos(s * .55); spark(...at(k), 2.6, '#ffffff'); }
            const [l, r] = [$('us-a'), $('us-b')]; if (l) { const p = (e, x) => Math.max(16, Math.min(w / 2 - 9 - e.offsetWidth, x - e.offsetWidth / 2)); l.style.left = `${p(l, ax)}px`; r.style.right = `${p(r, w - bx)}px`; l.style.top = r.style.top = `${base + 44}px`; }
        }
        const loop = (t) => { raf = requestAnimationFrame(loop); if (t - last < 42 || document.hidden || el.querySelector('.us-page').scrollTop > h) return; last = t; draw(t); };
        draw(0);
        if (!calm) raf = requestAnimationFrame(loop);
        return { stop: () => cancelAnimationFrame(raf), draw: () => draw(performance.now()) };
    }
    // Kavuşma yaklaştıkça iki ışık birbirine yürür: 60 gün ve öncesinde uçlarda, o gün yan yana
    function near() { const r = reunion(); if (!r.date) return 0; const left = r.date - Date.now(); return left <= 0 ? .985 : Math.max(0, Math.min(.9, 1 - left / (60 * DAY))); }

    // ---------- Kavuşma ----------
    const CITY = { sakarya: [40.76, 30.4], adapazarı: [40.78, 30.4], tarsus: [36.92, 34.89], mersin: [36.8, 34.63], adana: [37, 35.32], ankara: [39.93, 32.86], istanbul: [41.01, 28.98], izmir: [38.42, 27.14], kayseri: [38.72, 35.49], bursa: [40.19, 29.06], antalya: [36.9, 30.7], konya: [37.87, 32.48], kocaeli: [40.77, 29.94], izmit: [40.77, 29.94], düzce: [40.84, 31.16], bolu: [40.73, 31.61], eskişehir: [39.78, 30.52], gaziantep: [37.07, 37.38], hatay: [36.2, 36.16], samsun: [41.29, 36.33], trabzon: [41, 39.72], erzurum: [39.9, 41.27], diyarbakır: [37.91, 40.24], van: [38.5, 43.38], sivas: [39.75, 37.02], niğde: [37.97, 34.68], nevşehir: [38.62, 34.71], aksaray: [38.37, 34.03], osmaniye: [37.07, 36.25], muğla: [37.22, 28.36], çanakkale: [40.15, 26.41], balıkesir: [39.65, 27.89], denizli: [37.78, 29.09], malatya: [38.35, 38.31], şanlıurfa: [37.16, 38.8] };
    const reunion = () => { const d = localStorage.getItem('dilala_reunion_date'), date = d ? new Date(d) : null; return { from: localStorage.getItem('dilala_reunion_from') || 'Sakarya', to: localStorage.getItem('dilala_reunion_to') || 'Tarsus', raw: d || '', date: date && !isNaN(date) ? date : null }; };
    function distance(a, b) { const [p, q] = [a, b].map(x => CITY[x.trim().toLocaleLowerCase('tr')]); if (!p || !q) return null; const r = Math.PI / 180, x = Math.sin((q[0] - p[0]) * r / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin((q[1] - p[1]) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(x))); }
    const span = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };

    // ---------- Mektuplar ----------
    const own = () => get('dilala_letters', []);
    const daily = () => [...loveLetters.map((t, i) => ({ id: 'h' + i, text: t })), ...own().filter(l => !l.open)];
    const log = () => get('dilala_letter_log', []);
    // Bugünün mektubu: açılmışsa aynısı, açılmamışsa en uzun süredir okunmayan
    function today() {
        const l = daily(), done = log().find(x => x.d === key());
        if (done) return { letter: l.find(x => x.id === done.id) || l[0], opened: true };
        if (localStorage.getItem('dilala_letter_date') === new Date().toLocaleDateString('tr-TR')) return { letter: l[(parseInt(localStorage.getItem('dilala_letter_index')) || 0) % loveLetters.length], opened: true };
        const seen = {}; log().forEach(x => { seen[x.id] = x.d; });
        const old = parseInt(localStorage.getItem('dilala_letter_index'));
        if (!log().length && old >= 0) return { letter: l[(old + 1) % loveLetters.length], opened: false };
        return { letter: l.reduce((a, b) => (seen[b.id] || '') < (seen[a.id] || '') ? b : a), opened: false };
    }
    O2.usLetter = () => {
        const { letter, opened } = today(), env = $('us-env');
        if (env.classList.contains('open')) { env.classList.remove('open'); return; }
        env.classList.add('open'); buzz([40, 40, 80]);
        if (opened) return;
        set('dilala_letter_log', [...log(), { d: key(), id: letter.id }].slice(-400));
        // Eski ekranla uyum
        localStorage.setItem('dilala_letter_date', new Date().toLocaleDateString('tr-TR'));
        if (/^h/.test(letter.id)) localStorage.setItem('dilala_letter_index', letter.id.slice(1));
        setTimeout(() => { const s = $('us-env-t'); if (s) s.textContent = 'Yarın yeni bir mektup var'; }, 900);
    };
    O2.usWrite = (id) => {
        const l = own().find(x => x.id === id) || { text: '', open: '' };
        sheet(id ? 'Mektubu düzenle' : 'Mektup yaz', `
            <textarea id="us-t" class="us-paper" rows="7" maxlength="1200" placeholder="Canım…">${esc(l.text)}</textarea>
            <label class="us-f">Ne zaman açılsın?<input type="date" id="us-d" min="${key(new Date(Date.now() + DAY))}" value="${l.open || ''}"></label><p class="us-hint">Boş bırakırsan günlük mektupların arasına karışır, bir gün karşına çıkar. Tarih seçersen zarf o güne kadar açılmaz.</p>
            <button class="us-go" onclick="O2.usWriteSave('${id || ''}')">Zarfa koy</button>${id ? `<button class="us-quiet" onclick="O2.usWriteDrop('${id}')">Mektubu sil</button>` : ''}`);
    };
    O2.usWriteSave = (id) => { const text = $('us-t').value.trim(), open = $('us-d').value; if (!text) { $('us-t').focus(); return; } const l = own(), old = l.find(x => x.id === id); if (old) Object.assign(old, { text, open }); else l.push({ id: 'm' + Date.now(), text, open, made: key() }); if (set('dilala_letters', l)) { closeSheet(); render(); say(open ? `Zarf ${long(parse(open))} günü açılacak` : 'Mektup zarfa kondu'); } };
    O2.usWriteDrop = (id) => { if (!confirm('Bu mektup silinsin mi?')) return; set('dilala_letters', own().filter(x => x.id !== id)); closeSheet(); render(); };
    O2.usRead = (id, title) => { const l = [...daily(), ...own()].find(x => x.id === id); if (!l) return; if (l.open && !log().some(x => x.id === id)) { set('dilala_letter_log', [...log(), { d: key(), id, k: 1 }]); buzz([40, 40, 80]); } sheet(title || 'Mektup', `<div class="us-letter">${esc(l.text)}</div>${/^m/.test(id) ? `<button class="us-quiet" onclick="O2.usWrite('${id}')">Düzenle</button>` : ''}`); };
    O2.usBox = () => {
        const seen = log().slice().reverse(), all = [...daily(), ...own().filter(l => l.open)], mine = own().filter(l => !seen.some(x => x.id === l.id));
        sheet('Mektup kutusu', `${seen.length ? `<div class="us-list">${seen.map(x => { const l = all.find(y => y.id === x.id); return l ? `<button onclick="O2.usRead('${l.id}','${esc(long(parse(x.d)))}')"><b>${esc(l.text.length > 64 ? l.text.slice(0, 62) + '…' : l.text)}</b><small>${long(parse(x.d))}</small></button>` : ''; }).join('')}</div>` : '<p class="us-hint">Açtığın mektuplar burada birikir.</p>'}
            ${mine.length ? `<h4>Senin yazdıkların</h4><div class="us-list">${mine.map(l => `<button onclick="O2.usWrite('${l.id}')"><b>${esc(l.text.length > 64 ? l.text.slice(0, 62) + '…' : l.text)}</b><small>${l.open ? `${long(parse(l.open))} günü açılacak` : 'günlük mektupların arasında'}</small></button>`).join('')}</div>` : ''}`);
    };

    // ---------- Anılar ----------
    // Çekim tarihleri fotoğrafların kendi kaydından; bilinmeyen boş
    const TITLE = { adana: ['Adana', '2025-12-13'], sahil: ['Sahil', ''], eymir: ['Eymir', '2025-11-25'], ankara: ['Ankara', '2025-11-18'], mangal: ['Mangal', '2025-11-26'], kayseri: ['Kayseri', ''], dugun: ['Düğün', ''], sinema: ['Sinema', ''], mersin: ['Mersin', '2026-01-04'], park: ['Park', '2025-11-19'] };
    const book = () => ({ edits: {}, own: [], ...get('dilala_anilar', {}) });
    function memories() {
        const b = book(), base = dilalaMemories.map(m => { const id = m.img.replace(/^.*\/|\.\w+$/g, ''), [title, date] = TITLE[id] || [id, '']; return { id, title, date, note: m.note, img: m.img, ...(b.edits[id] || {}) }; });
        return [...base, ...b.own].map(m => ({ ...m, src: localStorage.getItem('dilala_foto_' + m.id) || m.img || '' })).sort((a, c) => (a.date || '9') < (c.date || '9') ? -1 : 1);
    }
    const shrink = (file) => new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const k = Math.min(1, 1000 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .74)); }; i.onerror = () => no(new Error('Fotoğraf açılamadı')); i.src = u; });
    let picked = null;
    O2.usMemory = (id) => {
        const m = memories().find(x => x.id === id) || { title: '', note: '', date: '', src: '' }, mine = id && book().own.some(x => x.id === id);
        picked = null;
        sheet(id ? 'Anıyı düzenle' : 'Yeni anı', `
            <label class="us-pick ${m.src ? 'has' : ''}" id="us-pick" style="${m.src ? `background-image:url('${m.src}')` : ''}"><input type="file" accept="image/*" onchange="O2.usPick(this)"><span>${m.src ? 'Fotoğrafı değiştir' : 'Fotoğraf seç'}</span></label>
            <label class="us-f">Neredeydik?<input id="us-mt" maxlength="40" value="${esc(m.title)}" placeholder="Eymir"></label><label class="us-f">Ne zaman?<input type="date" id="us-md" value="${m.date || ''}"></label>
            <textarea id="us-mn" class="us-paper" rows="4" maxlength="400" placeholder="Fotoğrafın arkasına ne yazalım?">${esc(m.note)}</textarea>
            <button class="us-go" onclick="O2.usMemorySave('${id || ''}')">Sakla</button>${mine ? `<button class="us-quiet" onclick="O2.usMemoryDrop('${id}')">Anıyı sil</button>` : ''}`);
    };
    O2.usPick = async (i) => { if (!i.files[0]) return; try { picked = await shrink(i.files[0]); const p = $('us-pick'); p.style.backgroundImage = `url('${picked}')`; p.classList.add('has'); p.querySelector('span').textContent = 'Fotoğrafı değiştir'; } catch (e) { say(e.message); } };
    O2.usMemorySave = (id) => {
        const v = { title: $('us-mt').value.trim() || 'Biz', date: $('us-md').value, note: $('us-mn').value.trim() }, b = book(), k = id || 'a' + Date.now();
        if (!id && !picked) { say('Önce bir fotoğraf seç'); return; }
        if (picked) try { localStorage.setItem('dilala_foto_' + k, picked); } catch (e) { say('Telefonda yer kalmadı. Eklediğin eski anılardan birini silmeyi dene'); return; }
        const o = b.own.find(x => x.id === k); if (o) Object.assign(o, v); else if (id) b.edits[id] = { ...b.edits[id], ...v }; else b.own.push({ id: k, ...v });
        if (set('dilala_anilar', b)) { closeSheet(); render(k); if (O2.usWallRefresh) O2.usWallRefresh(k); say('Saklandı'); }
    };
    O2.usMemoryDrop = (id) => { if (!confirm('Bu anı ve fotoğrafı silinsin mi?')) return; const b = book(); b.own = b.own.filter(x => x.id !== id); set('dilala_anilar', b); localStorage.removeItem('dilala_foto_' + id); closeSheet(); render(); if (O2.usWallRefresh) O2.usWallRefresh(); };
    O2.usFav = (id, on) => { const b = book(), o = b.own.find(x => x.id === id); if (o) o.fav = on; else b.edits[id] = { ...b.edits[id], fav: on }; set('dilala_anilar', b); };
    O2.usFlip = (b) => { b.classList.toggle('back'); b.setAttribute('aria-pressed', b.classList.contains('back')); buzz(20); };

    // ---------- Özel günler ----------
    const strip = (t) => t.replace(/[^\p{L}\p{N}\s.,'’-]/gu, '').trim();
    const dates = () => [...specialDates.map((d, i) => ({ id: 'g' + i, name: strip(d.name), month: d.month, day: d.day, year: d.name.startsWith('İlişki') || d.name.startsWith('Tanışma') ? 2025 : 0 })), ...get('dilala_days', [])].map(d => { const n = midnight(); let at = new Date(n.getFullYear(), d.month - 1, d.day); if (at < n) at = new Date(n.getFullYear() + 1, d.month - 1, d.day); return { ...d, at, left: daysTo(at), nth: d.year ? at.getFullYear() - d.year : 0 }; }).sort((a, b) => a.left - b.left);
    O2.usDay = (id) => { const d = get('dilala_days', []).find(x => x.id === id); sheet(d ? 'Günü düzenle' : 'Yeni özel gün', `<label class="us-f">Adı<input id="us-dn" maxlength="40" value="${d ? esc(d.name) : ''}" placeholder="İlk konserimiz"></label><label class="us-f">Tarihi<input type="date" id="us-dd" value="${d ? `${d.year || 2025}-${pad(d.month)}-${pad(d.day)}` : ''}"></label><p class="us-hint">Her yıl aynı gün hatırlatılır.</p><button class="us-go" onclick="O2.usDaySave('${id || ''}')">Ekle</button>${d ? `<button class="us-quiet" onclick="O2.usDayDrop('${id}')">Sil</button>` : ''}`); };
    O2.usDaySave = (id) => { const name = $('us-dn').value.trim(), v = $('us-dd').value; if (!name || !v) { say('Adını ve tarihini yaz'); return; } const [year, month, day] = v.split('-').map(Number), l = get('dilala_days', []).filter(x => x.id !== id); l.push({ id: id || 'k' + Date.now(), name, year, month, day }); if (set('dilala_days', l)) { closeSheet(); render(); } };
    O2.usDayDrop = (id) => { set('dilala_days', get('dilala_days', []).filter(x => x.id !== id)); closeSheet(); render(); };

    O2.usReunion = () => { const r = reunion(); sheet('Kavuşma', `<div class="us-two"><label class="us-f">Nereden<input id="us-rf" maxlength="24" value="${esc(r.from)}"></label><label class="us-f">Nereye<input id="us-rt" maxlength="24" value="${esc(r.to)}"></label></div><label class="us-f">Ne zaman?<input type="datetime-local" id="us-rd" value="${esc(r.raw)}"></label><button class="us-go" onclick="O2.usReunionSave()">Geri sayımı başlat</button>${r.raw ? '<button class="us-quiet" onclick="O2.usReunionSave(true)">Tarihi kaldır</button>' : ''}`); };
    O2.usReunionSave = (clear) => { const d = $('us-rd').value; if (!clear && !d) { say('Kavuşacağınız günü seç'); return; } localStorage.setItem('dilala_reunion_from', $('us-rf').value.trim() || 'Sakarya'); localStorage.setItem('dilala_reunion_to', $('us-rt').value.trim() || 'Tarsus'); if (clear) localStorage.removeItem('dilala_reunion_date'); else localStorage.setItem('dilala_reunion_date', d); closeSheet(); render(); buzz([40, 60, 40]); };

    // ==========================================
    // 📄 SAYFA
    // ==========================================
    function render(focus) {
        if (!el) return;
        const page = el.querySelector('.us-page'), y = page.scrollTop, old = el.querySelector('.us-reel'), x = old ? old.scrollLeft : 0;
        if (sky) sky.stop();
        const r = reunion(), km = distance(r.from, r.to), t = today(), caps = own().filter(l => l.open).sort((a, b) => a.open < b.open ? -1 : 1), d = dates(), mem = memories();
        page.innerHTML = `
            <section class="us-sky"><canvas id="us-sky" aria-hidden="true"></canvas><h1>Bizim Alanımız</h1><span class="us-city" id="us-a">${esc(r.from)}</span><span class="us-city" id="us-b">${esc(r.to)}</span>
                <button class="us-count" onclick="O2.usReunion()" id="us-count"></button></section>
            <section class="us-days"><p>Birlikte</p><strong id="us-n1"></strong><p>gün</p><small id="us-n2"></small><small id="us-n3"></small></section>
            <section class="us-mail"><h2>Bugünün mektubu</h2>
                <button class="us-env" id="us-env" onclick="O2.usLetter()" aria-label="Mektubu aç ya da kapat"><span class="us-env-back"></span><span class="us-env-paper"><em>${esc(t.letter.text)}</em></span><span class="us-env-front"></span><span class="us-env-flap"></span><i class="us-seal"></i></button>
                <p id="us-env-t" role="status">${t.opened ? 'Bugünkü mektubu açtın, yeniden okumak için dokun' : 'Mührüne dokun'}</p>
                ${caps.length ? `<div class="us-caps">${caps.map(c => { const left = daysTo(parse(c.open)); return left > 0 ? `<div><b>${long(parse(c.open))}</b><span>${left} gün sonra açılacak</span></div>` : `<button onclick="O2.usRead('${c.id}','${esc(long(parse(c.open)))}')"><b>${long(parse(c.open))}</b><span>${log().some(z => z.id === c.id) ? 'yeniden oku' : 'açılmayı bekliyor'}</span></button>`; }).join('')}</div>` : ''}
                <div class="us-pair"><button onclick="O2.usWrite()">Mektup yaz</button><button onclick="O2.usBox()">Mektup kutusu</button></div></section>
            <section class="us-mem"><div class="us-h"><h2>Biz</h2><button class="us-add" onclick="O2.usMemory()" aria-label="Yeni anı ekle">${PLUS}</button></div>
                <div class="us-reel">${mem.map(m => `<figure data-id="${m.id}"><button class="us-photo" aria-pressed="false" onclick="O2.usFlip(this)"><span class="f"><img loading="lazy" decoding="async" src="${m.src}" alt="${esc(m.title)}"></span><span class="b"><em>${esc(m.note)}</em></span></button><figcaption><div><b>${esc(m.title)}</b><small>${m.date ? long(parse(m.date)) : 'tarihini ekle'}</small></div><button onclick="O2.usMemory('${m.id}')">Düzenle</button></figcaption></figure>`).join('')}</div>
                <p class="us-hint">Arkasını okumak için fotoğrafa dokun.</p><button class="us-link" onclick="openPolaroidWall()">Polaroid duvarını aç</button></section>
            <section class="us-cal"><div class="us-h"><h2>Günlerimiz</h2><button class="us-add" onclick="O2.usDay()" aria-label="Özel gün ekle">${PLUS}</button></div>
                <div class="us-line">${d.map((e, i) => `<${/^k/.test(e.id) ? `button onclick="O2.usDay('${e.id}')"` : 'div'} class="${i ? '' : 'next'}"><span><b>${esc(e.name)}</b><small>${e.at.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}${e.nth ? `, ${e.nth}. yıl` : ''}</small></span><strong>${e.left === 0 ? 'bugün' : e.left === 1 ? 'yarın' : `${e.left}<small> gün</small>`}</strong></${/^k/.test(e.id) ? 'button' : 'div'}>`).join('')}</div></section>
            <p class="us-end">${km ? `Aramızda kuş uçuşu ${num(km)} kilometre var. ` : ''}Mesafeler sadece rakamlardan ibarettir.</p>`;
        tick();
        sky = startSky($('us-sky'));
        page.scrollTop = y;
        const reel = el.querySelector('.us-reel'), f = focus && reel.querySelector(`[data-id="${focus}"]`);
        reel.scrollLeft = f ? f.offsetLeft - 24 : x;
        // Dosyası eksik fotoğraf boş kalmasın
        reel.querySelectorAll('img').forEach(i => { i.onerror = () => { i.closest('.us-photo').classList.add('gone'); }; });
    }
    function tick() {
        const c = $('us-count'), r = reunion(), now = Date.now();
        if (!c) return;
        const left = r.date ? r.date - now : null, n = left === null ? 0 : Math.floor(left / DAY);
        c.innerHTML = left === null ? '<b class="s">Ne zaman kavuşuyoruz?</b><span>Günü seç, iki ışık birbirine yürüsün</span>' : left <= 0 ? (now - r.date < 7 * DAY ? '<b class="s">Kavuştuk</b><span>Yeni bir gün seçmek için dokun</span>' : '<b class="s">Sıradaki kavuşma ne zaman?</b><span>Günü seç, iki ışık birbirine yürüsün</span>') : n > 0 ? `<b>${n}</b><span>gün ${Math.floor(left / 36e5) % 24} saat ${Math.floor(left / 6e4) % 60} dakika sonra yan yanayız</span>` : `<b class="t">${span(left)}</b><span>sonra yan yanayız</span>`;
        const days = daysTo(TOGETHER) * -1, met = daysTo(MET) * -1, next = Math.ceil((days + 1) / 100) * 100, at = new Date(TOGETHER.getFullYear(), TOGETHER.getMonth(), TOGETHER.getDate() + next);
        $('us-n1').textContent = num(days);
        $('us-n2').textContent = `${num(met)} gündür tanışıyoruz`;
        $('us-n3').textContent = `${num(next)}. günümüz ${long(at)}, ${next - days} gün kaldı`;
    }

    // ---------- Alt sayfa ----------
    function sheet(title, html) { closeSheet(true); const s = document.createElement('div'); s.className = 'us-sheet'; s.innerHTML = `<div class="us-shade" onclick="O2.usSheetClose()"></div><div class="us-panel" role="dialog" aria-label="${esc(title)}"><header><h3>${esc(title)}</h3><button onclick="O2.usSheetClose()" aria-label="Kapat">${X}</button></header><div class="us-body">${html}</div></div>`; el.appendChild(s); requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('on'))); }
    function closeSheet(now) { const s = el && el.querySelector('.us-sheet'); if (!s) return; if (now) return s.remove(); s.classList.remove('on'); setTimeout(() => s.remove(), 280); }
    O2.usSheetClose = () => closeSheet();

    // ---------- Aç / kapat ----------
    function layer(cls) { if (el) el.remove(); el = document.createElement('div'); el.id = 'o2-us'; el.className = `us ${cls || ''}`; document.body.appendChild(el); return el; }
    window.openDilalaScreen = (hello) => {
        clearInterval(timer);
        if (sky) { sky.stop(); sky = null; }
        layer().innerHTML = `<div class="us-page"></div><button class="us-x" onclick="closeDilalaScreen()" aria-label="Kapat">${X}</button><div class="us-toast" id="us-say" role="status"></div>`;
        if (O2.markLayer) O2.markLayer();
        render();
        timer = setInterval(tick, 1000);
        if (hello === true) { const h = document.createElement('div'); h.className = 'us-hello'; h.innerHTML = '<b>Hoşgeldin Aşguuuummm!</b><span>Burası sadece ikimizin.</span>'; el.appendChild(h); setTimeout(() => h.classList.add('go'), 2600); setTimeout(() => h.remove(), 3500); }
    };
    window.closeDilalaScreen = () => { clearInterval(timer); if (sky) { sky.stop(); sky = null; } if (el) el.remove(); el = null; };
    const baseBack = O2.back;
    O2.back = () => {
        const wall = $('polaroid-wall-screen');
        if (el && wall && wall.style.display === 'flex') return closePolaroidWall();
        if (el) { if (el.querySelector('.us-sheet')) closeSheet(); else closeDilalaScreen(); return; }
        baseBack();
    };

    // Kilit: tarayıcı kutusu yerine kendi ekranımız
    const baseToggle = O2.toggleDilala;
    O2.toggleDilala = () => {
        if (document.body.classList.contains('dilala-mode')) return baseToggle();
        O2.closeSheet(true);
        layer('lock').innerHTML = `<canvas id="us-sky" aria-hidden="true"></canvas><button class="us-x" onclick="closeDilalaScreen()" aria-label="Kapat">${X}</button><form class="us-lock" id="us-lock"><h2>Bizim Alanımız</h2><label for="us-key">Bizi başlatan günü yaz</label><input id="us-key" type="password" inputmode="numeric" autocomplete="off" placeholder="gg.aa.yyyy"><p id="us-bad" role="alert"></p><button class="us-go">Aç</button></form><div class="us-page" hidden></div>`;
        sky = startSky($('us-sky'));
        $('us-lock').onsubmit = (e) => { e.preventDefault(); if (setDilalaMode(true, $('us-key').value.trim())) { O2.render(); openDilalaScreen(true); } else { $('us-bad').textContent = 'Bu gün bizim günümüz değil. Yeniden dene.'; const f = $('us-lock'); f.classList.remove('no'); void f.offsetWidth; f.classList.add('no'); buzz([60, 40, 60]); $('us-key').select(); } };
        setTimeout(() => { const k = $('us-key'); if (k) k.focus(); }, 350);
    };

    // Eski panonun saniyelik sayaçları artık görünmüyor
    const stopOld = () => { try { clearInterval(dilalaTimerInterval); clearInterval(reunionCounterInterval); } catch (e) { } };
    window.startDilalaTimer = stopOld;
    setTimeout(stopOld, 0); document.addEventListener('DOMContentLoaded', () => setTimeout(stopOld, 1500));
    O2.usMemories = memories; O2.usSay = say; O2.usSheet = sheet;
    O2.usNear = near; O2.usSun = sun;
})();
