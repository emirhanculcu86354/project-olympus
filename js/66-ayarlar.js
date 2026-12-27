// Olympus — Ayarlar: gruplu, dokununca kendiliğinden kaydeden ekran. Bildirim sesleri de burada.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const LS = O2.LS, I = (n, c) => O2.icon(n, c), esc = (v) => escapeHTML(v), $ = (id) => document.getElementById(id);

    // ---------- Sesler (iPhone'da aynı adla uygulama paketinde de var: assets/sesler) ----------
    const SOUNDS = { olympus: ['Olympus', 'Üç nota, klasik'], kristal: ['Kristal', 'İnce ve parlak'], zafer: ['Zafer', 'Yükselen fanfar'], nabiz: ['Nabız', 'İki tok vuruş'], gong: ['Gong', 'Derin ve uzun'], duduk: ['Düdük', 'Hakem düdüğü, en dikkat çekeni'], sessiz: ['Sessiz', 'Yalnızca ekranda görünür'] };
    const WHERE = { notif: 'Hatırlatıcılar', rest: 'Dinlenme bitti' };
    const chosen = (k) => { const v = (LS.get('oly2_sounds', {}) || {})[k]; return SOUNDS[v] ? v : 'olympus'; };
    O2.soundFile = (k) => chosen(k) === 'sessiz' ? '' : `${chosen(k)}.wav`;
    let player = null;
    O2.playSound = (k, name = chosen(k)) => {
        if (player) player.pause();
        if (name === 'sessiz') return;
        player = new Audio(`assets/sesler/${name}.wav`);
        player.play().catch(() => { });
    };
    O2.soundSheet = () => {
        sub('Bildirim sesi', `${Object.entries(WHERE).map(([k, t]) => `
            <div class="o2-pf-title">${t}</div>
            <div class="o2-pf" role="radiogroup" aria-label="${t}">${Object.entries(SOUNDS).map(([id, [n, d]]) => `<button class="o2-pf-row" role="radio" aria-checked="${chosen(k) === id}" onclick="O2.soundPick('${k}','${id}')"><span class="o2-pf-main"><b>${n}</b><small>${d}</small></span>${chosen(k) === id ? I('check', 'o2-pf-tick') : ''}</button>`).join('')}</div>`).join('')}
            <p class="o2-pf-note">${O2.isIOSApp && O2.isIOSApp() ? 'Telefon sessizdeyken bildirim sesi çalmaz.' : 'Tarayıcı ve web uygulamasında bu ses, uygulama açıkken çalar. Kapalıyken cihazın kendi bildirim sesi duyulur.'}</p>`);
    };
    O2.soundPick = async (k, id) => {
        LS.set('oly2_sounds', { ...(LS.get('oly2_sounds', {}) || {}), [k]: id });
        O2.playSound(k);
        O2.soundSheet();
        if (k === 'notif' && O2.refreshNotifications) O2.refreshNotifications(); // kurulmuş bildirimler yeni sesle yenilenir
    };

    // ---------- Parçalar ----------
    const row = (icon, tone, title, note, end, act) => `<${act ? `button onclick="${act}"` : 'div'} class="o2-pf-row"><i style="--c:${tone}">${I(icon)}</i><span class="o2-pf-main"><b>${title}</b>${note ? `<small>${note}</small>` : ''}</span>${end === undefined ? I('chev', 'chev') : end}</${act ? 'button' : 'div'}>`;
    const sw = (icon, tone, title, note, on, act) => `<button class="o2-pf-row" role="switch" aria-checked="${!!on}" onclick="${act}"><i style="--c:${tone}">${I(icon)}</i><span class="o2-pf-main"><b>${title}</b>${note ? `<small>${note}</small>` : ''}</span><span class="o2-switch ${on ? 'on' : ''}"></span></button>`;
    const step = (key, v, d) => `<span class="o2-pf-step"><button onclick="O2.setStep('${key}',-${d})" aria-label="Azalt">−</button><b>${v}</b><button onclick="O2.setStep('${key}',${d})" aria-label="Artır">+</button></span>`;
    const pick = (opts, cur, fn) => `<span class="o2-pf-pick">${opts.map(([v, l]) => `<button class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}" onclick="${fn}('${v}')">${l}</button>`).join('')}</span>`;
    const group = (title, rows) => `<div class="o2-pf-title">${title}</div><div class="o2-pf">${rows.filter(Boolean).join('')}</div>`;
    const GOLD = '#c9a24a', BLUE = '#3f8fd6', RED = '#d6505f', GREEN = '#2f9e6b', VIOLET = '#7d6ad6', GREY = '#5b5b66';

    let top = 0;
    // Alt ekran: başlığın solundaki ok ayarlara geri götürür
    const back = () => { const h = document.querySelector('#o2-sheet-layer .o2-sheet-head'); if (!h || h.querySelector('.o2-pf-back')) return; const b = document.createElement('button'); b.className = 'o2-icon-btn o2-pf-back'; b.setAttribute('aria-label', 'Ayarlara dön'); b.innerHTML = I('chev'); b.onclick = () => O2.settingsSheet(true); h.prepend(b); };
    const sub = (title, html) => { const old = document.querySelector('#o2-sheet-layer .o2-sheet-body'), y = old && old.dataset.set === title ? old.scrollTop : 0; O2.sheet(title, html); const b = document.querySelector('#o2-sheet-layer .o2-sheet-body'); b.dataset.set = title; b.scrollTop = y; back(); };
    O2.setGo = (name, ...a) => { const b = document.querySelector('#o2-sheet-layer .o2-sheet-body'); top = b ? b.scrollTop : 0; O2.haptic(6); O2[name](...a); back(); };
    O2.seasonSheet = () => sub('Mevsim teması', O2.seasonSettingsHTML());

    O2.settingsSheet = (keep) => {
        const s = O2.settings(), user = typeof auth !== 'undefined' && auth.currentUser, start = LS.raw('olympus_start_date', O2.dayKey());
        const old = document.querySelector('#o2-sheet-layer .o2-sheet-body[data-set="ana"]'), y = old ? old.scrollTop : keep ? top : 0;
        O2.sheet('Ayarlar', `
            <div class="o2-pf-me"><img src="${esc($('o2-avatar-img').src)}" alt=""><div><b>${esc((user && user.displayName) || O2.userName())}</b><small>${esc((user && user.email) || 'Misafir oturumu')}</small></div></div>
            ${group('Görünüm', [
                sw('grid', GOLD, 'Sade görünüm', 'Önemli bölümler üstte, gerisi tek dokunuşta', s.sade, 'O2.toggleSade();O2.settingsSheet()'),
                row('list', GOLD, 'Ana ekranı düzenle', 'Bölümleri seç, sürükleyip sırala', undefined, 'O2.homeEdit(true)'),
                O2.seasonSettingsHTML && row('spark', GOLD, 'Mevsim teması', '', undefined, "O2.setGo('seasonSheet')"),
                sw('heart', RED, 'Dilala modu', 'Özel program ve diyet, şifreyle açılır', document.body.classList.contains('dilala-mode'), 'O2.toggleDilala()')
            ])}
            ${group('Antrenman', [
                row('clock', BLUE, 'Set arası dinlenme', '', step('restSec', `${s.restSec} sn`, 15)),
                row('train', BLUE, 'Haftalık hedef', '', step('weeklyTarget', `${s.weeklyTarget} seans`, 1)),
                row('scale', BLUE, 'Hedef kilo', s.goalWeight ? `${O2.fmtNum(s.goalWeight, 1)} kg` : 'Belirlenmedi', undefined, "O2.setGo('goalSheet')"),
                row('flame', BLUE, 'Günlük hareket hedefleri', 'Kalori, egzersiz, adım', undefined, "O2.setGo('moveGoalSheet')"),
                row('today', BLUE, 'Program başlangıcı', '', `<input class="o2-pf-date" type="date" aria-label="Program başlangıç tarihi" value="${esc(start)}" onchange="O2.setStart(this.value)">`),
                sw('bolt', BLUE, 'Sesli koç', 'Seti, dinlenmeyi, rekorları ve koşuda kilometreyi söyler', s.voiceCoach, "O2.setFlip('voiceCoach')")
            ])}
            ${group('Bildirimler', [
                row('bell', RED, 'Hatırlatıcılar', 'Antrenman, akış, öğün, Akademi, su', undefined, "O2.setGo('remindersSheet')"),
                row('sound', RED, 'Bildirim sesi', `${SOUNDS[chosen('notif')][0]} · dinlenmede ${SOUNDS[chosen('rest')][0]}`, undefined, "O2.setGo('soundSheet')")
            ])}
            ${group('Haftalık rapor', [
                row('clock', GREEN, 'Rapor günü', '', pick([['sun', 'Pazar'], ['mon', 'Pazartesi']], s.reportDay, 'O2.setReportDay')),
                sw('progress', GREEN, 'O gün açılışta göster', 'Rapor tam ekran açılır, kapatıp devam edersin', s.reportShow, "O2.setFlip('reportShow')"),
                sw('mail', GREEN, 'E-postama da gönder', '', s.weeklyMail, "O2.setFlip('weeklyMail')"),
                row('trophy', GREEN, 'Raporu şimdi aç', '', undefined, 'O2.closeSheet(true);O2.reportOpen(1)')
            ])}
            ${group('Sağlık ve veriler', [
                row('heart', RED, 'Hareket ve sağlık verisi', O2.healthSupported && O2.healthSupported() || O2.isIOSApp && O2.isIOSApp() ? 'Adım, egzersiz, kalori, uyku' : 'Telefondaki uygulamadan gelir, burada görünür', undefined, "O2.setGo('healthSheet')"),
                O2.iosFeaturesSheet && row('shield', GREY, 'iPhone özellikleri', 'Face ID, canlı sayaç, widget, Siri', undefined, "O2.setGo('iosFeaturesSheet')"),
                row('run', '#e2662e', 'Strava geçmişini al', '', undefined, "O2.setGo('stravaSheet')"),
                row('settings', GREY, 'Veri ve yedek', user ? 'Bulut yedeği açık' : 'Yedek için giriş yap', undefined, "O2.setGo('backupSheet')")
            ])}
            ${group('Akademi ve yapay zekâ', [
                row('shield', VIOLET, 'Olympus Akademi', 'Sınav ve mülakat hazırlığı', undefined, 'O2.openAcademyHub()'),
                row('spark', VIOLET, 'Yapay zekâ anahtarı', localStorage.getItem('OLY_API_KEY') ? 'Kayıtlı' : 'Girilmedi · koç notu ve komisyon için gerekli', undefined, "O2.setGo('geminiKeySheet')")
            ])}
            ${group('Uygulama', [
                row('today', GREY, 'Açılış ekranı', '', pick([['training', 'Training'], ['hub', 'Super App']], O2.isTrainingHome() ? 'training' : 'hub', 'O2.setLaunch')),
                row('grid', GREY, 'Super App', 'KPSS, Finans, Garaj, Arcade ve diğerleri', undefined, 'O2.openSuperApp()'),
                row('swap', GREY, 'Klasik Olympus', 'Önceki tasarım, veriler ortak', undefined, 'O2.openClassic()')
            ])}
            <p class="o2-pf-note" style="text-align:center">Değişiklikler kendiliğinden kaydedilir.</p>`);
        const b = document.querySelector('#o2-sheet-layer .o2-sheet-body');
        b.dataset.set = 'ana'; b.scrollTop = y;
    };
    const after = () => { O2.render(); O2.settingsSheet(); };
    O2.setFlip = (k) => { O2.saveSettings({ [k]: !O2.settings()[k] }); O2.haptic(8); after(); };
    O2.setStep = (k, d) => { const [lo, hi] = { restSec: [15, 600], weeklyTarget: [1, 14] }[k]; O2.saveSettings({ [k]: O2.clamp(O2.settings()[k] + d, lo, hi) }); O2.haptic(6); after(); };
    O2.setStart = (v) => { if (!v) return; localStorage.setItem('olympus_start_date', v); after(); };
    O2.setReportDay = (v) => { O2.saveSettings({ reportDay: v }); O2.haptic(8); after(); if (O2.refreshNotifications) O2.refreshNotifications(); };
    O2.setLaunch = (v) => { O2.setLaunchTarget(v); O2.settingsSheet(); };
})();
