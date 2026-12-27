// Olympus — iPhone uygulaması (Capacitor) farkları: dosya paylaşma ve giriş ekranı. Web sürümünde hiçbir şey yapmaz.
(function () {
    const O2 = window.O2 = window.O2 || {};
    O2.isIOSApp = () => !!(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios');

    // Uygulama içinde "indir" çalışmaz; iOS paylaşım sayfası açılır (Dosyalar'a kaydet, Drive, e-posta…)
    O2.shareFile = async (blob, name) => {
        try {
            await navigator.share({ files: [new File([blob], name, { type: blob.type })] });
        } catch (e) {
            if (e && e.name === 'AbortError') return;
            console.warn('Dosya paylaşılamadı:', e);
            O2.toast('Dosya paylaşılamadı', 'bolt');
        }
    };

    if (!O2.isIOSApp()) return;
    document.documentElement.classList.add('ios-app');

    // Google, Apple ve GitHub uygulama içi pencerede girişe izin vermiyor: aynı e-postaya şifre belirlenir
    const google = document.getElementById('google-login-btn');
    if (google) {
        document.querySelectorAll('#google-login-btn, #login-screen [onclick="appleLogin()"], #login-screen [onclick="githubLogin()"]').forEach(b => { b.style.display = 'none'; });
        const note = document.createElement('div');
        note.style.cssText = 'padding:14px 16px;border-radius:16px;border:1px solid rgba(255,255,255,.12);font-size:13px;line-height:1.55;color:#a9a9b4;text-align:left';
        note.innerHTML = '<b style="display:block;margin-bottom:4px;color:#f5f5f7">Google ile mi giriş yapıyordun?</b>Yukarıya aynı e-postanı yaz ve şifre belirle. Verilerin aynı hesapta kalır.<button type="button" class="ot-btn ot-btn-ghost" style="margin-top:12px">Şifre belirleme bağlantısı gönder</button>';
        note.querySelector('button').onclick = () => sendPasswordResetEmail();
        google.before(note);
    }
})();
