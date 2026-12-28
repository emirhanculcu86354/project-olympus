// Capacitor'ın Android'e paketlediği www/ klasörünü proje kökündeki güncel dosyalarla yeniden oluşturur.
// Kullanım: npm run build   (Android için: npm run android, iPhone için: .github/workflows/ios.yml)
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');

const FILES = [
    'index.html', 'olympus.html', 'style.css', 'sw.js', 'manifest.json',
    'icon.png', 'bank.png', 'bmw.png', 'bmw_g20.glb', 'megane.glb',
    'engine.mp3', 'music.mp3', 'acılıs.mp4', 'privacypolicy.html'
];
const DIRS = ['data', 'js', 'css', 'assets', 'culbase_system', 'games', 'memories'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const file of FILES) {
    const src = path.join(root, file);
    if (!fs.existsSync(src)) { console.warn(`⚠️  Atlandı (bulunamadı): ${file}`); continue; }
    fs.copyFileSync(src, path.join(out, file));
}
for (const dir of DIRS) {
    fs.cpSync(path.join(root, dir), path.join(out, dir), { recursive: true });
}

// Telefon uygulaması internetsiz de açılsın: açılışta gereken kütüphaneler CDN yerine paketin içinden okunur.
const nm = (p) => path.join(root, 'node_modules', p);
const VENDOR = {
    'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js': 'chart.js/dist/chart.umd.js',
    'https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js': 'canvas-confetti/dist/confetti.browser.js',
    'https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js': 'firebase/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.8.1/firebase-auth-compat.js': 'firebase/firebase-auth-compat.js',
    'https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore-compat.js': 'firebase/firebase-firestore-compat.js',
    'https://www.gstatic.com/firebasejs/10.8.1/firebase-database-compat.js': 'firebase/firebase-database-compat.js',
    'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css': 'leaflet/dist/leaflet.css',
    'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js': 'leaflet/dist/leaflet.js',
    'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.css': 'maplibre-gl/dist/maplibre-gl.css',
    'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.js': 'maplibre-gl/dist/maplibre-gl.js',
    'https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js': '@emailjs/browser/dist/email.min.js'
};
const page = path.join(out, 'olympus.html');
let html = fs.readFileSync(page, 'utf8');
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
for (const [url, src] of Object.entries(VENDOR)) {
    if (!html.includes(url)) throw new Error(`olympus.html içinde bulunamadı: ${url}`);
    fs.copyFileSync(nm(src), path.join(out, 'vendor', path.basename(src)));
    html = html.split(url).join('vendor/' + path.basename(src));
}
fs.cpSync(nm('leaflet/dist/images'), path.join(out, 'vendor', 'images'), { recursive: true });

// Yazı tipleri de paketten: Google Fonts bağlantıları kaldırılır, Türkçe karakterler latin-ext dosyasındadır
let fonts = '';
fs.mkdirSync(path.join(out, 'vendor', 'files'), { recursive: true });
for (const [name, weights] of Object.entries({ manrope: [400, 500, 600, 700, 800], caveat: [400, 500, 700] })) {
    for (const w of weights) {
        const css = fs.readFileSync(nm(`@fontsource/${name}/${w}.css`), 'utf8');
        for (const block of css.match(/@font-face\s*{[^}]*}/g)) {
            const file = (block.match(/files\/([\w-]+\.woff2)/) || [])[1];
            if (!file || !/-latin(-ext)?-\d+-/.test(file)) continue;
            fs.copyFileSync(nm(`@fontsource/${name}/files/${file}`), path.join(out, 'vendor', 'files', file));
            fonts += block.replace(/src:[^;]*;/, `src: url(files/${file}) format('woff2');`) + '\n';
        }
    }
}
if (!/latin-ext/.test(fonts)) throw new Error('Türkçe karakterli yazı tipi dosyası bulunamadı');
fs.writeFileSync(path.join(out, 'vendor', 'fonts.css'), fonts);
html = html.replace(/<link[^>]*href="https:\/\/fonts\.googleapis\.com\/css2\?family=(?:Manrope|Caveat)[^>]*>/g, '').replace('</title>', '</title>\n    <link rel="stylesheet" href="vendor/fonts.css">');

fs.writeFileSync(page, html);

// Kurulum araçları Türkçe karakterli dosya adını bozabiliyor (iPhone imzası geçersiz kalır); uygulamanın kullanmadığı bu dosyalar pakete girmez.
(function clean(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (/[^\x20-\x7e]/.test(e.name)) {
            if (html.includes(e.name)) throw new Error(`Kullanılan dosyanın adı ASCII olmalı: ${e.name}`);
            fs.rmSync(p, { recursive: true });
        } else if (e.isDirectory()) clean(p);
    }
})(out);

console.log(`✅ www/ güncellendi (${FILES.length} dosya, ${DIRS.length} klasör).`);
