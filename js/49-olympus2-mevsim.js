// Olympus Training — Mevsim teması: renkler css/olympus2.css → body[data-mevsim], burada tema seçimi ve arka plan parçacıkları
// Kayıt: oly2_season = { mode: 'off' | 'auto' | 'kis' | 'ilkbahar' | 'yaz' | 'sonbahar', density: 0-3 }
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS;
    const $ = (id) => document.getElementById(id);
    const KEY = 'oly2_season';
    const FRAME_MS = 1000 / 30;           // 30 kare/sn yeterli, pili yormaz
    const AREA_PER_BIT = [0, 17000, 9000, 4500]; // yoğunluk → tane başına düşen px²
    const MAX_BITS = 220;

    const config = () => ({ mode: 'off', density: 2, ...(LS.get(KEY, {}) || {}) });
    // Takvimdeki mevsim (tema kapalı olsa da meydan okumalar bunu kullanır)
    O2.calendarSeason = (d = new Date()) => ['kis', 'ilkbahar', 'yaz', 'sonbahar'][Math.floor(((d.getMonth() + 1) % 12) / 3)];
    O2.activeSeason = () => { const { mode } = config(); return mode === 'off' ? null : mode === 'auto' ? O2.calendarSeason() : SEASONS[mode] ? mode : null; };
    // Grafik çubukları için üst/alt renk
    O2.chartGradient = () => {
        const s = O2.activeSeason();
        return s && !document.body.classList.contains('dilala-mode') ? SEASONS[s].chart : ['#f6dea0', '#b9842c'];
    };

    // ==========================================
    // 🍃 MEVSİMLER: sayı çarpanı, düşüş hızı (eksi = yükselir) ve tek tanenin çizimi
    // ==========================================
    const dot = (f, r) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fill(); };
    const SEASONS = {
        kis: {
            label: '❄️ Kış', effect: 'Kar yağışı', chart: ['#f0f9ff', '#5aa5e0'], amount: 1, speed: 1, colors: ['#eaf5ff'],
            draw: (f) => dot(f, .8 + f.z * 2)
        },
        ilkbahar: {
            label: '🌸 İlkbahar', effect: 'Çiçek yaprakları', chart: ['#e4f9d8', '#6fb56a'], amount: .5, speed: .8, colors: ['#ffc4d6', '#ffe1ea', '#f7a8c0'],
            draw: (f) => { ctx.rotate(f.t); ctx.beginPath(); ctx.ellipse(0, 0, 2.5 + f.z * 2.5, 1.4 + f.z * 1.6, 0, 0, 6.2832); ctx.fill(); }
        },
        yaz: {
            label: '☀️ Yaz', effect: 'Ateş böcekleri', chart: ['#ffe0c2', '#ee7a5a'], amount: .45, speed: -.35, colors: ['#ffd98a', '#ffb36b'],
            draw: (f) => {
                const glow = .35 + .65 * Math.abs(Math.sin(f.t * .9));
                ctx.globalAlpha = f.a * glow * .25; dot(f, 5 + f.z * 4);
                ctx.globalAlpha = f.a * glow; dot(f, 1 + f.z * 1.2);
            }
        },
        sonbahar: {
            label: '🍂 Sonbahar', effect: 'Dökülen yapraklar', chart: ['#ffd9a8', '#b8622a'], amount: .4, speed: 1.1, colors: ['#e08a3c', '#c4552d', '#e7b04a'],
            draw: (f) => {
                const r = 3.5 + f.z * 4;
                ctx.rotate(Math.sin(f.t) * 1.2 + f.sway);
                ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(0, -r * .9, r, 0); ctx.quadraticCurveTo(0, r * .9, -r, 0); ctx.fill();
            }
        }
    };

    // ==========================================
    // 🎞️ TUVAL
    // ==========================================
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.createElement('canvas');
    canvas.id = 'mevsim-tuval';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    let bits = [], season = null, raf = 0, last = 0, w = 0, h = 0, scale = 1, sizedFor = '';

    const shown = (el) => el && !el.classList.contains('hidden') && el.style.display !== 'none';
    // Kardiyo ekranları kendi katmanında: taneler haritanın üstünde, yazıların altında
    const host = () => { const main = [$('oly2-screen'), $('hub-screen')].find(shown) || null; return main && main.id === 'oly2-screen' ? [$('o2-activity'), $('o2-run')].find(shown) || main : main; };
    // Oynatıcı, alt sayfa ya da bildirim paneli ekranı kapladığında boşuna çizme
    const covered = () => !!document.querySelector('.o2-player:not(.hidden), .o2-sheet-layer.open, .o2-inbox.open, .o2-studio:not(.hidden)');

    const newBit = (season, anywhere) => {
        const z = Math.random(); // derinlik: yakın taneler büyük, hızlı ve parlak
        const up = season.speed < 0;
        return {
            z, x: Math.random() * w, y: anywhere ? Math.random() * h : up ? h + 10 : -10,
            v: (16 + z * 34) * season.speed, a: .4 + z * .5, sway: 6 + Math.random() * 14, t: Math.random() * 6.28,
            color: season.colors[Math.floor(Math.random() * season.colors.length)]
        };
    };

    function resize(name) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const { density } = config();
        const key = [canvas.clientWidth, canvas.clientHeight, dpr, density, name].join();
        if (key === sizedFor) return;
        sizedFor = key;
        season = SEASONS[name];
        w = canvas.clientWidth; h = canvas.clientHeight;
        canvas.width = w * dpr; canvas.height = h * dpr;
        scale = dpr;
        const count = density ? Math.min(MAX_BITS, Math.round(w * h / AREA_PER_BIT[density] * season.amount)) : 0;
        bits = Array.from({ length: count }, () => newBit(season, true));
    }

    function frame(now) {
        raf = requestAnimationFrame(frame);
        if (now - last < FRAME_MS - 2) return;
        const dt = Math.min(.1, (now - last) / 1000);
        last = now;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, w, h);
        bits.forEach((f, i) => {
            f.t += dt; f.y += f.v * dt;
            if (f.y > h + 12 || f.y < -12) f = bits[i] = newBit(season, false);
            ctx.setTransform(scale, 0, 0, scale, (f.x + Math.sin(f.t * .8) * f.sway) * scale, f.y * scale);
            ctx.globalAlpha = f.a;
            ctx.fillStyle = f.color;
            season.draw(f);
        });
    }

    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    // Tuvali görünen ekrana taşır, gerekmiyorsa çizimi durdurur
    function sync() {
        const name = O2.activeSeason();
        const target = name && config().density && !calm.matches ? host() : null;
        if (!target) { stop(); if (canvas.parentNode) canvas.remove(); return; }
        if (canvas.parentNode !== target) { target.prepend(canvas); sizedFor = ''; }
        resize(name);
        if (document.hidden || covered()) return stop();
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }

    // ==========================================
    // 🎨 TEMA & AYARLAR
    // ==========================================
    function apply() {
        const name = O2.activeSeason() || '';
        const changed = (document.body.dataset.mevsim || '') !== name;
        if (name) document.body.dataset.mevsim = name; else delete document.body.dataset.mevsim;
        sync();
        return changed;
    }

    const refresh = () => {
        // Grafik ve halka renkleri çizim anında okunur: tema değişince ekranı yenile
        if (apply() && shown($('oly2-screen'))) O2.render();
    };

    O2.setSeason = (patch) => {
        LS.set(KEY, { ...config(), ...patch });
        O2.haptic(10);
        refresh();
        const box = $('o2-season-density');
        if (box) box.innerHTML = densityHTML();
    };

    const seg = (field, opts) => `<div class="o2-segment">${opts.map(([v, l]) =>
        `<button class="${v === config()[field] ? 'active' : ''}" onclick="O2.formPick(this); O2.setSeason({ ${field}: ${typeof v === 'string' ? `'${v}'` : v} })">${l}</button>`).join('')}</div>`;
    const note = (t) => `<p style="margin:8px 0 0;font-size:12px;color:var(--o2-text-3)">${t}</p>`;
    const densityHTML = () => {
        const name = O2.activeSeason();
        if (!name) return '';
        return `<label>${SEASONS[name].effect}</label>${seg('density', [[0, 'Yok'], [1, 'Hafif'], [2, 'Normal'], [3, 'Yoğun']])}
            ${calm.matches ? note('Cihazında "hareketi azalt" açık olduğu için hareketli efekt gösterilmez.') : ''}`;
    };

    O2.seasonSettingsHTML = () => `
        <div class="o2-section-head" style="margin-top:26px"><h3>Mevsim teması</h3></div>
        <div class="o2-field">${seg('mode', [['off', 'Kapalı'], ['auto', 'Mevsime göre'], ...Object.entries(SEASONS).map(([k, v]) => [k, v.label])])}
            ${note('"Mevsime göre" seçiliyse tema takvime uyarak kendiliğinden değişir.')}</div>
        <div class="o2-field" id="o2-season-density">${densityHTML()}</div>`;

    // Ekran ve katman geçişlerini izle (class/style değişimi yeterli)
    // Bildirim paneli ilk açılışta oluşturulduğu için ekrana eklenen katmanlar da izlemeye alınır.
    const watcher = new MutationObserver(() => { watch(); sync(); });
    const watched = new Set();
    function watch() {
        ['oly2-screen', 'hub-screen', 'o2-player', 'o2-cardio', 'o2-sheet-layer', 'o2-inbox', 'o2-studio', 'o2-sprint', 'o2-run', 'o2-activity'].forEach(id => {
            const el = $(id);
            if (!el || watched.has(el)) return;
            watched.add(el);
            watcher.observe(el, { attributes: true, attributeFilter: ['class', 'style'], childList: ['oly2-screen', 'o2-run', 'o2-activity'].includes(id) });
        });
    }
    watch();
    window.addEventListener('resize', sync);
    document.addEventListener('visibilitychange', refresh);
    calm.addEventListener('change', sync);
    apply();
})();
