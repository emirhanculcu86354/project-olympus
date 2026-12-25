// Olympus Training — Kış modu: gece mavisi tema (css/olympus2.css → body.kis-modu) ve kar yağışı
// Kayıt: oly2_winter = { mode: 'off' | 'on' | 'auto', density: 0-3 }. 'auto' yalnızca Aralık, Ocak ve Şubat'ta açılır.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS;
    const $ = (id) => document.getElementById(id);
    const KEY = 'oly2_winter';
    const FRAME_MS = 1000 / 30;           // 30 kare/sn yeterli, pili yormaz
    const AREA_PER_FLAKE = [0, 17000, 9000, 4500]; // yoğunluk → tane başına düşen px²
    const MAX_FLAKES = 220;

    const config = () => ({ mode: 'off', density: 2, ...(LS.get(KEY, {}) || {}) });
    const isWinter = (d = new Date()) => [11, 0, 1].includes(d.getMonth());
    O2.winterOn = () => { const { mode } = config(); return mode === 'on' || (mode === 'auto' && isWinter()); };

    // ==========================================
    // ❄️ KAR YAĞIŞI
    // ==========================================
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = document.createElement('canvas');
    canvas.id = 'kis-kar';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    let flakes = [], raf = 0, last = 0, w = 0, h = 0, sizedFor = '';

    const shown = (el) => el && !el.classList.contains('hidden') && el.style.display !== 'none';
    const host = () => [$('oly2-screen'), $('hub-screen')].find(shown) || null;
    // Oynatıcı, alt sayfa ya da bildirim paneli ekranı kapladığında boşuna çizme
    const covered = () => !!document.querySelector('.o2-player:not(.hidden), .o2-sheet-layer.open, .o2-inbox.open');

    const newFlake = (anywhere) => {
        const z = Math.random(); // derinlik: yakın taneler büyük, hızlı ve parlak
        return { x: Math.random() * w, y: anywhere ? Math.random() * h : -6, r: .8 + z * 2, v: 16 + z * 34, a: .4 + z * .5, sway: 6 + Math.random() * 14, t: Math.random() * 6.28 };
    };

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const { density } = config();
        const key = [canvas.clientWidth, canvas.clientHeight, dpr, density].join();
        if (key === sizedFor) return;
        sizedFor = key;
        w = canvas.clientWidth; h = canvas.clientHeight;
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#eaf5ff';
        const count = density ? Math.min(MAX_FLAKES, Math.round(w * h / AREA_PER_FLAKE[density])) : 0;
        flakes = Array.from({ length: count }, () => newFlake(true));
    }

    function frame(now) {
        raf = requestAnimationFrame(frame);
        if (now - last < FRAME_MS - 2) return;
        const dt = Math.min(.1, (now - last) / 1000);
        last = now;
        ctx.clearRect(0, 0, w, h);
        flakes.forEach((f, i) => {
            f.t += dt; f.y += f.v * dt;
            if (f.y > h + 6) f = flakes[i] = newFlake(false);
            ctx.globalAlpha = f.a;
            ctx.beginPath();
            ctx.arc(f.x + Math.sin(f.t * .8) * f.sway, f.y, f.r, 0, 6.2832);
            ctx.fill();
        });
    }

    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    // Tuvali görünen ekrana taşır, gerekmiyorsa yağışı durdurur
    function sync() {
        const target = O2.winterOn() && config().density && !calm.matches ? host() : null;
        if (!target) { stop(); if (canvas.parentNode) canvas.remove(); return; }
        if (canvas.parentNode !== target) target.prepend(canvas);
        resize();
        if (document.hidden || covered()) return stop();
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }

    // ==========================================
    // 🎨 TEMA & AYARLAR
    // ==========================================
    function apply() {
        const on = O2.winterOn();
        const changed = document.body.classList.contains('kis-modu') !== on;
        document.body.classList.toggle('kis-modu', on);
        sync();
        return changed;
    }

    const refresh = () => {
        // Grafik ve halka renkleri çizim anında okunur: tema değişince ekranı yenile
        if (apply() && shown($('oly2-screen'))) O2.render();
    };

    O2.setWinter = (patch) => {
        LS.set(KEY, { ...config(), ...patch });
        O2.haptic(10);
        refresh();
        const box = $('o2-winter-density');
        if (box) box.style.display = config().mode === 'off' ? 'none' : '';
    };

    O2.winterSettingsHTML = () => {
        const c = config();
        const seg = (field, opts) => `<div class="o2-segment">${opts.map(([v, l]) =>
            `<button class="${v === c[field] ? 'active' : ''}" onclick="O2.formPick(this); O2.setWinter({ ${field}: ${typeof v === 'string' ? `'${v}'` : v} })">${l}</button>`).join('')}</div>`;
        return `
            <div class="o2-section-head" style="margin-top:26px"><h3>❄️ Kış modu</h3></div>
            <div class="o2-field">${seg('mode', [['off', 'Kapalı'], ['on', 'Açık'], ['auto', 'Otomatik']])}
                <p style="margin:8px 0 0;font-size:12px;color:var(--o2-text-3)">Otomatik: Aralık, Ocak ve Şubat'ta kendiliğinden açılır.</p></div>
            <div class="o2-field" id="o2-winter-density" style="${c.mode === 'off' ? 'display:none' : ''}"><label>Kar yağışı</label>
                ${seg('density', [[0, 'Yok'], [1, 'Hafif'], [2, 'Normal'], [3, 'Yoğun']])}
                ${calm.matches ? '<p style="margin:8px 0 0;font-size:12px;color:var(--o2-text-3)">Cihazında "hareketi azalt" açık olduğu için kar yağmaz.</p>' : ''}</div>`;
    };

    // Ekran ve katman geçişlerini izle (class/style değişimi yeterli)
    // Bildirim paneli ilk açılışta oluşturulduğu için ekrana eklenen katmanlar da izlemeye alınır.
    const watcher = new MutationObserver(() => { watch(); sync(); });
    const watched = new Set();
    function watch() {
        ['oly2-screen', 'hub-screen', 'o2-player', 'o2-sheet-layer', 'o2-inbox'].forEach(id => {
            const el = $(id);
            if (!el || watched.has(el)) return;
            watched.add(el);
            watcher.observe(el, { attributes: true, attributeFilter: ['class', 'style'], childList: id === 'oly2-screen' });
        });
    }
    watch();
    window.addEventListener('resize', sync);
    document.addEventListener('visibilitychange', refresh);
    calm.addEventListener('change', sync);
    apply();
})();
