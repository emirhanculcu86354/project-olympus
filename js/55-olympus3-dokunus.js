// Olympus — dokunma davranışı: istenmeyen yakınlaşma ve eski modüllerin küçük düzeltmeleri
(function () {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    // Yakınlaştırmanın gerçekten işe yaradığı yerler (harita, 3B model, fotoğraf, taktik/PLC tuvali)
    const ZOOMABLE = '.leaflet-container, model-viewer, canvas, #fullscreen-image-viewer, #image-viewer-modal, #pdf-preview-modal';
    if (ios) {
        // iOS: küçük yazılı bir alana dokununca sayfa büyüyüp öyle kalıyordu
        const vp = document.querySelector('meta[name="viewport"]');
        if (vp) vp.content = 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover';
        document.addEventListener('gesturestart', (e) => { if (!e.target.closest || !e.target.closest(ZOOMABLE)) e.preventDefault(); }, { passive: false });
        // Klavye kapanınca kayık kalan sayfayı yerine oturt
        document.addEventListener('focusout', () => setTimeout(() => { if (!/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) window.scrollTo(0, 0); }, 60));
    }
})();

// Super App ana ekranı: canlı özet (mülakata kalan gün, haftalık seans, su)
(function () {
    const O2 = window.O2 = window.O2 || {};
    O2.renderHubLive = () => {
        const el = document.getElementById('hub2-live');
        if (!el || !O2.sessions) return;
        const go = (tab) => `O2.openFromHub(); O2.go('${tab}')`;
        const w = O2.water(), wk = O2.weekStats(0), t = O2.interviewTarget ? O2.interviewTarget() : null;
        const cell = (tab, v, u, l) => `<button onclick="${go(tab)}"><strong>${v}<small>${u}</small></strong><span>${l}</span></button>`;
        el.innerHTML = cell('academy', t ? t.left : '—', t ? ' gün' : '', t && t.est ? 'tahmini mülakat' : 'mülakata kalan')
            + cell('train', wk.sessions, `/${O2.settings().weeklyTarget}`, 'haftalık seans')
            + cell('today', O2.fmtNum(w.amount / 1000, 1), ' L', 'bugün su');
    };
    const hub = document.getElementById('hub-screen');
    if (hub) new MutationObserver(() => {
        if (hub.classList.contains('hidden')) return;
        O2.renderHubLive();
        if (O2.examCalendarReady) O2.examCalendarReady().then(O2.renderHubLive);
    }).observe(hub, { attributes: true, attributeFilter: ['class'] });
})();
