// Oly sohbet asistanı (Gemini), sürüklenebilir avatar, açılış animasyonu
// (script.js'ten bölündü; dosyalar olympus.html'deki sırayla yüklenir ve ortak global kapsamı paylaşır)

// OLY CHAT & AI MOTORU FONKSİYONLARI
// ==========================================

window.handleOlyKey = function (event) {
    if (event.key === 'Enter') {
        sendOlyMessage();
    }
};

// Sohbetin son mesajları: Oly önceki soruyu hatırlasın
let olyHistory = [];
window.sendOlyMessage = async function () {
    const input = document.getElementById('oly-input');
    const text = input.value.trim();
    if (!text) return;

    // Kullanıcı mesajını ekrana yaz
    appendOlyMessage(text, 'oly-user');
    input.value = '';
    olyHistory = [...olyHistory, { role: 'user', text }].slice(-11);
    if (olyHistory[0].role === 'model') olyHistory.shift();

    // "Oly yazıyor..." animasyonu ekle
    const typingIndicator = appendOlyMessage('Oly düşünüyor...', 'oly-typing');

    try {
        // GERÇEK GEMINI API ENTEGRASYONU
        const responseText = await askGeminiAI('', { system: OLY_SYSTEM, messages: olyHistory });
        olyHistory.push({ role: 'model', text: responseText });
        typingIndicator.remove(); // Göstergeyi sil
        appendOlyMessage(responseText, 'oly-ai');
    } catch (error) {
        typingIndicator.remove();
        olyHistory.pop();
        appendOlyMessage(error.message || 'Ufak bir bağlantı sorunu yaşadım. Tekrar dener misin?', 'oly-ai');
        console.error(error);
    }
};

function appendOlyMessage(text, className) {
    const container = document.getElementById('oly-messages-container');
    const msg = document.createElement('div');
    msg.className = `oly-message ${className}`;
    msg.innerHTML = escapeHTML(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^\s*[*-]\s+/gm, '• ').replace(/\n/g, '<br>');
    container.appendChild(msg);
    scrollToBottomOly();
    return msg;
}

function scrollToBottomOly() {
    const container = document.getElementById('oly-messages-container');
    container.scrollTop = container.scrollHeight;
}

// OLY AYARLARINI GÜNCELLEME
window.updateOlyKey = function () {
    if (window.O2 && O2.geminiKeySheet) return O2.geminiKeySheet();
    const newKey = prompt("Lütfen Gemini API anahtarınızı girin:", localStorage.getItem('OLY_API_KEY') || "");
    if (newKey) localStorage.setItem('OLY_API_KEY', newKey.trim());
};

// ==========================================
// 🤖 GEMINI MOTORU
// ==========================================
// Rol ve sınırlar her zaman çağıranın verdiği "system" metniyle belirlenir. Spor asistanı Oly'nin talimatı yalnızca
// Oly sohbetinde kullanılır; başka özelliklere (mülakat, plan, diyet) eklenmez.
const OLY_SYSTEM = "Sen Olympus Training uygulamasının asistanı Oly'sin. Fitness, beslenme, anatomi, antrenman programı ve motivasyon konularında Türkçe, samimi ve net cevap ver. Kısa paragraflar kullan. Tıbbi teşhis koyma; ağrı ve sakatlıkta doktora yönlendir.";
const GEMINI_NEUTRAL = "Türkçe yanıt ver. İstenen role, biçime ve uzunluğa tam uy. Emin olmadığın bilgiyi uydurma.";
// İlk yanıt veren model hatırlanır; model kaldırılırsa (404) sıradaki denenir
const GEMINI_MODELS = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.8-flash'];
let geminiModel = localStorage.getItem('OLY_GEMINI_MODEL');

// opts: system (rol) · messages [{ role: 'user' | 'model', text }] (verilirse prompt sona eklenir) · json · temperature · parts (görsel) · key
async function askGeminiAI(prompt, opts = {}) {
    const key = (opts.key || localStorage.getItem('OLY_API_KEY') || '').trim();
    if (!key || key === 'null') {
        updateOlyKey();
        throw new Error('Yapay zekâ için önce Gemini anahtarını gir.');
    }
    const contents = (opts.messages || []).map(m => ({ role: m.role, parts: [{ text: m.text }] }));
    if (prompt) contents.push({ role: 'user', parts: [{ text: prompt }, ...(opts.parts || [])] });
    const generationConfig = {};
    if (opts.temperature !== undefined) generationConfig.temperature = opts.temperature;
    if (opts.json) generationConfig.responseMimeType = 'application/json';
    const body = JSON.stringify({ systemInstruction: { parts: [{ text: opts.system || GEMINI_NEUTRAL }] }, contents, generationConfig });

    const models = [...new Set([geminiModel, ...GEMINI_MODELS].filter(Boolean))];
    for (const model of models) {
        const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 45000);
        let res;
        try {
            res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body, signal: abort.signal
            });
        } catch (e) {
            throw new Error(abort.signal.aborted ? 'Yapay zekâ zamanında yanıt vermedi. Tekrar dene.' : 'Yapay zekâya ulaşılamadı. İnternet bağlantını kontrol et.');
        } finally { clearTimeout(timer); }
        if (res.status === 404) continue;
        if (!res.ok) {
            const detail = await res.json().catch(() => ({}));
            console.error('Gemini hatası:', res.status, detail);
            const reason = JSON.stringify(detail);
            if (/API_KEY_INVALID|API key/i.test(reason) || res.status === 401 || res.status === 403) throw new Error('Gemini anahtarın geçersiz ya da yetkisiz. Ayarlar → Yapay zekâ anahtarı bölümünden yenile.');
            if (res.status === 429) throw new Error('Gemini kullanım sınırına ulaştın. Biraz bekleyip tekrar dene.');
            if (res.status >= 500) throw new Error('Gemini şu an yoğun. Birazdan tekrar dene.');
            throw new Error(`Yapay zekâ isteği kabul etmedi (${res.status}).`);
        }
        const data = await res.json();
        const parts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
        const text = parts.filter(p => !p.thought).map(p => p.text || '').join('').trim();
        if (!text) throw new Error('Yapay zekâ boş yanıt verdi. Soruyu değiştirip tekrar dene.');
        if (geminiModel !== model) { geminiModel = model; localStorage.setItem('OLY_GEMINI_MODEL', model); }
        return text;
    }
    throw new Error('Kullanılabilir Gemini modeli bulunamadı. Uygulamanın güncellenmesi gerekiyor.');
}
// JSON isteyen çağrılar: kod bloğu ya da fazladan metin gelse de nesneyi/diziyi ayıklar
async function askGeminiJSON(prompt, opts = {}) {
    const text = await askGeminiAI(prompt, { ...opts, json: true });
    const m = text.match(/[{[][\s\S]*[}\]]/);
    try { return JSON.parse(m ? m[0] : text); } catch (e) { throw new Error('Yapay zekânın yanıtı okunamadı. Tekrar dene.'); }
}

// ==========================================
// OLY AVATAR SÜRÜKLEME VE SIVI MIKNATIS MOTORU
// ==========================================
function initDraggableOly() {
    const avatar = document.getElementById('oly-avatar');
    let isDragging = false;
    let moved = false;
    let initialX, initialY, startLeft, startTop;

    const dragStart = (e) => {
        if (e.type === 'touchstart') {
            initialX = e.touches[0].clientX;
            initialY = e.touches[0].clientY;
        } else {
            initialX = e.clientX;
            initialY = e.clientY;
        }
        isDragging = true;
        moved = false;

        const rect = avatar.getBoundingClientRect();
        startLeft = rect.left;
        startTop = rect.top;

        // Oly'yi sıvı tam daire formuna sok!
        avatar.classList.add('dragging');
        avatar.style.transition = 'none';
    };

    const drag = (e) => {
        if (!isDragging) return;
        e.preventDefault();

        let currentX, currentY;
        if (e.type === 'touchmove') {
            currentX = e.touches[0].clientX;
            currentY = e.touches[0].clientY;
        } else {
            currentX = e.clientX;
            currentY = e.clientY;
        }

        const dx = currentX - initialX;
        const dy = currentY - initialY;

        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
            moved = true;
        }

        let newLeft = startLeft + dx;
        let newTop = startTop + dy;

        const maxX = window.innerWidth - avatar.offsetWidth;
        const maxY = window.innerHeight - avatar.offsetHeight;
        newLeft = Math.max(0, Math.min(newLeft, maxX));
        newTop = Math.max(0, Math.min(newTop, maxY));

        avatar.style.left = newLeft + 'px';
        avatar.style.top = newTop + 'px';
        avatar.style.right = 'auto';
    };

    const dragEnd = () => {
        if (!isDragging) return;
        isDragging = false;

        // Sıvı formunu kapat ve yumuşak geçişi aç
        avatar.classList.remove('dragging');
        avatar.style.transition = 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)';

        const rect = avatar.getBoundingClientRect();
        const centerX = window.innerWidth / 2;

        // Kenarlara yapışırken eski ölçülerini (45x80) geri veriyoruz
        avatar.style.width = '45px';
        avatar.style.height = '80px';

        if (rect.left + (rect.width / 2) > centerX) {
            // Sağa yapıştır
            avatar.style.left = 'auto';
            avatar.style.right = '0px';
            avatar.style.borderRadius = '80px 0 0 80px';
            avatar.style.justifyContent = 'flex-end';
            avatar.style.paddingRight = '8px';
            avatar.style.paddingLeft = '0';
        } else {
            // Sola yapıştır
            avatar.style.left = '0px';
            avatar.style.right = 'auto';
            avatar.style.borderRadius = '0 80px 80px 0';
            avatar.style.justifyContent = 'flex-start';
            avatar.style.paddingLeft = '8px';
            avatar.style.paddingRight = '0';
        }
    };

    avatar.onclick = (e) => {
        if (moved) {
            e.preventDefault();
            moved = false;
            return;
        }
        openOlyChat();
    };

    avatar.addEventListener('mousedown', dragStart);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', dragEnd);

    avatar.addEventListener('touchstart', dragStart, { passive: false });
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('touchend', dragEnd);
}

// Oly Chat Açılış/Kapanış (Güncellendi)
window.openOlyChat = function () {
    const chatWin = document.getElementById('oly-chat-window');
    const avatar = document.getElementById('oly-avatar');
    chatWin.classList.add('open');
    // Avatarı küçülterek gizle (Sağda da solda da olsa sorun olmaz)
    avatar.style.transform = 'scale(0)';
    if (navigator.vibrate) navigator.vibrate(30);
    scrollToBottomOly();
};

window.closeOlyChat = function () {
    document.getElementById('oly-chat-window').classList.remove('open');
    document.getElementById('oly-avatar').style.transform = 'scale(1)'; // Avatarı geri getir
};
// ==========================================
// 🎬 YÜKLEME (SPLASH) EKRANI ANİMASYONU
// ==========================================
function playSplashAnimation(onCompleteCallback) {
    const loadingScreen = document.getElementById('loading-screen');

    if (!loadingScreen) {
        if (onCompleteCallback) onCompleteCallback();
        return;
    }

    // Logo animasyonu ~1,2 sn (css/olympus2.css → .ot-splash). Sayfa açıldığından beri geçen süre düşülür;
    // giriş kontrolü geç gelirse fazladan beklenmez.
    const elapsed = performance.now();
    setTimeout(() => {
        // Ekranı CSS ile yukarı kaydır (Perde açılışı)
        loadingScreen.classList.add('slide-up-animation');

        // CSS animasyon süresi dolunca arkaplandan tamamen sil ve yönlendir
        setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 450);
        if (onCompleteCallback) onCompleteCallback();
    }, Math.max(0, 1300 - elapsed));
}
