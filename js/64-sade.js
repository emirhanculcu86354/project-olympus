// Olympus — Sade görünüm (varsayılan kapalı). Hiçbir bölümü silmez: çizilmiş sayfadaki bölümleri yeniden sıralar ve
// geri kalanını tek dokunuşla açılan bir yerde toplar. Kapatılınca sayfa eskisi gibi çizilir.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const on = () => !!O2.settings().sade;
    const ui = { more: false, tab: 'genel', all: {} };
    O2.toggleSade = () => { O2.saveSettings({ sade: !on() }); ui.more = false; apply(); O2.closeSheet(); O2.render(); O2.toast(on() ? 'Sade görünüm açık' : 'Tam görünüm açık', 'check'); };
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
    const PAGES = {
        today(box) {
            const s = split(box), first = pick(s, ['#baslik', '#devam', 'Bugünün seansı', '#hareket', '#hazirlik', 'Bu hafta', 'Hızlı kayıt']);
            // "Bugünün seansı"nın ardındaki akış kartı ve "Bu hafta"nın ardındaki Akademi kartı da kendi bölümünde kalır
            const rest = s.filter(x => !first.includes(x)), names = rest.length;
            box.replaceChildren();
            add(box, first);
            const b = document.createElement('button');
            b.className = 'o2-btn o2-btn-ghost o2-btn-block o2-sade-more';
            b.textContent = ui.more ? 'Daha az göster' : `Diğer bölümler (${names})`;
            b.onclick = () => { ui.more = !ui.more; O2.haptic(8); O2.render(); };
            box.appendChild(b);
            if (ui.more) add(box, rest);
            else { const h = document.createElement('div'); h.hidden = true; add(h, rest); box.appendChild(h); }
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
