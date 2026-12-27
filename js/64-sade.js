// Olympus — Sade görünüm (varsayılan açık, ayarlardan kapanır). Hiçbir bölümü silmez: çizilmiş sayfadaki bölümleri yeniden sıralar ve
// geri kalanını tek dokunuşla açılan bir yerde toplar. Kapatılınca sayfa eskisi gibi çizilir.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const on = () => !!O2.settings().sade;
    const ui = { more: false, edit: false, tab: 'genel', all: {} };
    O2.toggleSade = () => { O2.saveSettings({ sade: !on() }); ui.more = ui.edit = false; apply(); O2.render(); O2.toast(on() ? 'Sade görünüm açık' : 'Tam görünüm açık', 'check'); };
    const apply = () => document.body.classList.toggle('o2-sade', on());

    // Sayfayı bölümlere ayırır: başlık + ardından gelenler. Başlıksız kartlar kendi başına bölümdür.
    function split(box) {
        const out = [];
        let cur = null;
        [...box.children].forEach(el => {
            if (el.classList.contains('o2-section-head')) { cur = { name: el.querySelector('h3').textContent.trim(), els: [el] }; out.push(cur); }
            else if (cur) cur.els.push(el);
            else out.push({ name: el.classList.contains('o2-hero-head') ? '#baslik' : el.classList.contains('o2-mv') ? '#hareket' : el.classList.contains('o2-readiness') ? '#hazirlik' : el.getAttribute('onclick') === 'O2.resumeSession()' ? '#devam' : '#diger', els: [el] });
        });
        return out;
    }
    const add = (box, sec) => sec.forEach(s => s.els.forEach(e => box.appendChild(e)));
    const pick = (secs, names) => names.flatMap(n => secs.filter(s => typeof n === 'string' ? s.name === n : n.test(s.name)));

    // ---------- Ana ekran düzeni: hangi bölümler, hangi sırayla ----------
    const SECTIONS = {
        session: 'Bugünün seansı', flow: 'Sıradaki işin', move: 'Hareket halkaları', readiness: 'Hazırlık', week: 'Bu hafta', academy: 'Akademi ve mülakat', log: 'Hızlı kayıt',
        briefing: 'Günün özeti', rings: 'Su, kalori, haftalık seans', tests: 'Fiziki test', alerts: 'Akıllı uyarılar', review: 'Haftalık değerlendirme', weather: 'Hava durumu', challenges: 'Meydan okumalar',
        dilala: 'Bizim Alanımız', tasks: 'Günlük görevler', coach: 'Oly Koç', explore: 'Keşfet'
    };
    const DEFAULT = ['session', 'flow', 'move', 'readiness', 'week', 'academy', 'log'];
    const layout = () => { const l = O2.settings().home; return (Array.isArray(l) ? l : DEFAULT).filter(id => SECTIONS[id]); };
    // renderToday'deki <!--s:ad--> işaretleri arasında kalanlar bir bölümdür
    function home(box) {
        const map = {};
        let cur = 'head';
        [...box.childNodes].forEach(n => {
            if (n.nodeType === 8 && n.data.startsWith('s:')) { cur = n.data.slice(2); return; }
            if (n.nodeType !== 1) return;
            const w = map[cur] = map[cur] || Object.assign(document.createElement('div'), { className: 'o2-sec' });
            w.dataset.sec = cur;
            if (!w.firstElementChild && n.classList.contains('o2-section-head')) w.classList.add('titled');
            w.appendChild(n);
        });
        const show = layout(), dil = document.body.classList.contains('dilala-mode');
        return { map, show, rest: Object.keys(SECTIONS).filter(id => !show.includes(id) && (id !== 'dilala' || dil)) };
    }
    const saveHome = (l) => O2.saveSettings({ home: l });
    O2.homeMore = () => { ui.more = !ui.more; O2.haptic(8); O2.render(); };
    O2.homeEdit = (v) => { ui.edit = v; O2.haptic(v ? 30 : 10); if (v && (O2.ui.tab !== 'today' || !on())) { if (!on()) { O2.saveSettings({ sade: true }); apply(); } O2.closeSheet(true); O2.go('today'); } else { O2.closeSheet(true); O2.render(); } document.getElementById('o2-view').scrollTop = 0; };
    O2.homeHide = (id) => { saveHome(layout().filter(x => x !== id)); O2.haptic(10); O2.render(); };
    O2.homeShow = (id) => { saveHome([...layout().filter(x => x !== id), id]); O2.haptic(10); O2.render(); };
    O2.homeReset = () => { saveHome(null); O2.haptic(10); O2.render(); O2.toast('İlk düzene dönüldü', 'check'); };
    O2.homeMove = (id, d) => { const l = layout(), i = l.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= l.length) return; l.splice(j, 0, l.splice(i, 1)[0]); saveHome(l); O2.render(); const h = document.querySelector(`.o2-ed[data-sec="${id}"] .o2-ed-grip`); if (h) h.focus(); };
    const GRIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
    function editor(box, map, show, rest) {
        if (map.head) { map.head.className = 'o2-ed-head'; map.head.innerHTML = '<h1 class="o2-title">Ana ekranım</h1><button class="o2-btn o2-btn-gold" onclick="O2.homeEdit(false)">Bitti</button>'; }
        const p = document.createElement('p');
        p.className = 'o2-ed-tip'; p.textContent = 'Sürükleyerek sırala. Eksiye basınca bölüm silinmez, aşağıya iner.';
        const list = document.createElement('div');
        list.className = 'o2-ed-list';
        show.forEach((id, i) => {
            const el = document.createElement('div'), empty = !map[id];
            el.className = 'o2-ed'; el.dataset.sec = id; el.style.setProperty('--d', `${-(i % 3) * .11}s`);
            el.innerHTML = `<div class="o2-ed-bar"><button class="o2-ed-minus" aria-label="${SECTIONS[id]}: gizle" onclick="O2.homeHide('${id}')"></button><b>${SECTIONS[id]}</b><button class="o2-ed-grip" aria-label="${SECTIONS[id]}: sırasını değiştir, yukarı ve aşağı ok tuşları">${GRIP}</button></div><div class="o2-ed-view" inert>${empty ? '<p>Bugün gösterecek bir şey yok; olduğunda burada çıkar.</p>' : ''}</div>`;
            if (!empty) el.lastElementChild.appendChild(map[id]);
            el.querySelector('.o2-ed-grip').addEventListener('keydown', e => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); O2.homeMove(id, d); } });
            list.appendChild(el);
        });
        const more = document.createElement('div');
        more.innerHTML = `${rest.length ? `<div class="o2-section-head"><h3>Eklenebilir bölümler</h3></div><div class="o2-ed-add">${rest.map(id => `<button onclick="O2.homeShow('${id}')"><i></i><span>${SECTIONS[id]}</span></button>`).join('')}</div>` : ''}<button class="o2-btn o2-btn-ghost o2-btn-block" style="margin-top:20px" onclick="O2.homeReset()">İlk düzene dön</button>`;
        box.append(p, list, more);
        list.addEventListener('pointerdown', grab);
    }

    // ---------- Sürükleme ----------
    let drag = null;
    function grab(e) {
        const el = e.target.closest('.o2-ed');
        if (!el || drag || e.button > 0 || e.target.closest('.o2-ed-minus')) return;
        const grip = !!e.target.closest('.o2-ed-grip'), x0 = e.clientX, y0 = e.clientY;
        if (grip || e.pointerType === 'mouse') { e.preventDefault(); return lift(el, e); }
        // Kartın kendisi: kısa basılı tutunca kalkar, kaydırmaya engel olmaz
        const stop = () => { clearTimeout(t); ['pointermove', 'pointerup', 'pointercancel'].forEach(n => window.removeEventListener(n, watch)); };
        const watch = (m) => { if (m.type !== 'pointermove' || Math.hypot(m.clientX - x0, m.clientY - y0) > 8) stop(); };
        const t = setTimeout(() => { stop(); lift(el, e); }, 220);
        ['pointermove', 'pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, watch));
    }
    const noScroll = (e) => { if (drag) e.preventDefault(); };
    document.addEventListener('touchmove', noScroll, { passive: false });
    function lift(el, e) {
        const view = document.getElementById('o2-view'), items = [...el.parentElement.children], tops = items.map(x => x.offsetTop), i = items.indexOf(el);
        drag = { el, view, items, tops, i, to: i, y0: e.clientY, y: e.clientY, s0: view.scrollTop, step: el.offsetHeight + 12, id: e.pointerId };
        el.classList.add('up'); el.parentElement.classList.add('moving');
        O2.haptic(20);
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
        drag.raf = requestAnimationFrame(tick);
    }
    const move = (e) => { if (drag && e.pointerId === drag.id) drag.y = e.clientY; };
    function tick() {
        if (!drag) return;
        const d = drag, r = d.view.getBoundingClientRect(), up = r.top + 90 - d.y, down = d.y - (r.bottom - 130);
        if (up > 0) d.view.scrollTop -= Math.min(14, up / 5); else if (down > 0) d.view.scrollTop += Math.min(14, down / 5);
        const dy = d.y - d.y0 + d.view.scrollTop - d.s0, mid = d.tops[d.i] + dy + d.el.offsetHeight / 2;
        let to = d.items.filter((x, k) => k !== d.i && d.tops[k] + x.offsetHeight / 2 < mid).length;
        if (to !== d.to) { d.to = to; O2.haptic(6); }
        d.el.style.transform = `translateY(${dy}px) scale(1.03)`;
        d.items.forEach((x, k) => { if (k !== d.i) x.style.transform = k > d.i && k <= to ? `translateY(${-d.step}px)` : k < d.i && k >= to ? `translateY(${d.step}px)` : ''; });
        d.raf = requestAnimationFrame(tick);
    }
    function drop(e) {
        if (!drag || (e.pointerId !== drag.id)) return;
        const d = drag;
        tick(); cancelAnimationFrame(d.raf);
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', drop); window.removeEventListener('pointercancel', drop);
        drag = null;
        const l = d.items.map(x => x.dataset.sec);
        if (e.type !== 'pointercancel' && d.to !== d.i) { l.splice(d.to, 0, l.splice(d.i, 1)[0]); saveHome(l); }
        O2.haptic(12); O2.render();
    }
    // Arka planda gelen bir güncelleme, parmaktaki kartı düşürmesin
    const baseRender = O2.render;
    O2.render = () => { if (drag) return; if (O2.ui.tab !== 'today') ui.edit = false; baseRender(); };

    // iPhone'daki gibi: ana ekranda bir karta basılı tutunca düzenleme açılır
    let hold = null;
    document.addEventListener('pointerdown', (e) => {
        clearTimeout(hold && hold.t); hold = null;
        if (!on() || ui.edit || O2.ui.tab !== 'today' || e.button > 0 || !e.target.closest || !e.target.closest('#o2-view .o2-sec') || e.target.closest('input, textarea, select')) return;
        hold = { x: e.clientX, y: e.clientY, t: setTimeout(() => { hold = null; const eat = (c) => { c.preventDefault(); c.stopPropagation(); }; window.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', eat, true), 700); O2.homeEdit(true); }, 600) };
    });
    ['pointerup', 'pointercancel', 'pointermove', 'scroll'].forEach(n => document.addEventListener(n, (e) => { if (hold && (n !== 'pointermove' || Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8)) { clearTimeout(hold.t); hold = null; } }, true));

    const PAGES = {
        today(box) {
            const { map, show, rest } = home(box);
            box.replaceChildren();
            map.head && box.appendChild(map.head);
            if (ui.edit) return editor(box, map, show, rest);
            [map.resume, ...show.map(id => map[id])].forEach(e => e && e.firstElementChild && box.appendChild(e));
            const full = rest.filter(id => map[id] && map[id].firstElementChild), foot = document.createElement('div');
            foot.className = 'o2-home-foot';
            foot.innerHTML = `${full.length ? `<button class="o2-btn o2-btn-ghost" onclick="O2.homeMore()">${ui.more ? 'Daha az göster' : `Diğer bölümler (${full.length})`}</button>` : ''}<button class="o2-btn o2-btn-ghost" onclick="O2.homeEdit(true)">Düzenle</button>`;
            box.appendChild(foot);
            if (ui.more) full.forEach(id => box.appendChild(map[id]));
        },
        progress(box) {
            const s = split(box), G = { genel: ['Genel', [/^#diger/, 'Haftalık koç', 'Tutarlılık', 'Haftalık rapor']], guc: ['Güç', ['Haftalık hacim', 'Güç seviyesi', 'Kişisel rekorlar', 'Hacim dengesi', 'Kas toparlanması']], vucut: ['Vücut', ['Ağırlık trendi', 'Uyku & nabız', 'Ölçüler', 'Gelişim fotoğrafları']], kardiyo: ['Kardiyo', ['Kardiyo']] };
            const known = Object.values(G).flatMap(g => pick(s, g[1])), left = s.filter(x => x.name !== '#baslik' && !known.includes(x));
            box.replaceChildren();
            add(box, pick(s, ['#baslik']));
            const nav = document.createElement('nav');
            nav.className = 'o2-tabs o2-sade-tabs'; nav.setAttribute('aria-label', 'İlerleme bölümleri');
            nav.innerHTML = Object.entries(G).map(([k, g]) => `<button class="${k === ui.tab ? 'active' : ''}" onclick="O2.sadeTab('${k}')">${g[0]}</button>`).join('');
            box.appendChild(nav);
            Object.entries(G).forEach(([k, g]) => { const d = document.createElement('div'); d.hidden = k !== ui.tab; add(d, pick(s, g[1])); if (k === 'genel') add(d, left); box.appendChild(d); });
        },
        profile(box) {
            // Uzun ızgaraların ilk dördü görünür
            split(box).filter(s => ['Başarımlar', 'Meydan okumalar'].includes(s.name)).forEach(s => {
                const grid = s.els.slice(1).find(e => e.children.length > 4);
                if (!grid || ui.all[s.name]) return;
                [...grid.children].slice(4).forEach(e => { e.hidden = true; e.classList.add('o2-sade-hide'); });
                const b = document.createElement('button');
                b.className = 'o2-btn o2-btn-ghost o2-btn-block o2-sade-more'; b.textContent = `Tümünü göster (${grid.children.length})`;
                b.onclick = () => { ui.all[s.name] = true; O2.render(); };
                grid.after(b);
            });
        }
    };
    O2.sadeTab = (k) => { ui.tab = k; O2.haptic(8); O2.render(); };
    O2.sadeApply = (view) => {
        if (!on() || !PAGES[O2.ui.tab]) return;
        const box = view.querySelector('.o2-page > .o2-stagger') || view.querySelector('.o2-page');
        try { PAGES[O2.ui.tab](box); } catch (e) { console.warn('Sade görünüm uygulanamadı:', e); }
    };
    document.addEventListener('DOMContentLoaded', apply);
    if (document.readyState !== 'loading') apply();
})();
