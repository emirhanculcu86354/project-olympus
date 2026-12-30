// Olympus — Polaroid duvarı: tuğla duvar, ledli ip, mandalla asılı fotoğraflar (WebGL çizim + ip ve sarkaç fiziği)
// Fotoğraflar js/72 → O2.usMemories. Kayıt: dilala_duvar = { msg, mode, room, tilt }. WebGL yoksa eski duvar (js/17) açılır.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const oldOpen = window.openPolaroidWall, KEY = 'dilala_duvar', G = 1500, STEP = 1 / 120, DEPTH = 1150, FONT = "'Caveat', 'Segoe Script', cursive";
    const esc = (v) => escapeHTML(v), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), buzz = (p) => { if (navigator.vibrate) navigator.vibrate(p); };
    const conf = () => { let c = {}; try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { } return { msg: 'İyi ki biz', mode: 0, room: 0, tilt: 0, ...c }; };
    const keep = (p) => { try { localStorage.setItem(KEY, JSON.stringify({ ...conf(), ...p })); } catch (e) { } };
    const MODES = ['Işıklar sabit', 'Işıklar nefes alıyor', 'Işıklar pırıldıyor', 'Işıklar kalp gibi atıyor'];
    const day = (s) => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); };
    const rand = (s) => { let x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const IC = { x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), lamp: svg('<path d="M9 18h6M10 21h4M8.5 15A6 6 0 1 1 15.500 15c-.6.500-.5 1.200-.5 3h-6c0-1.800.1-2.500-.5-3z"/>'), led: svg('<path d="M2 6c5 6 15 6 20 0"/><path d="M6 10.500v3M12 12v3M18 10.500v3"/>'), play: svg('<path d="M8 5l11 7-11 7z"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), tilt: svg('<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4 8v8M20 8v8"/>'), heart: svg('<path d="M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11.500 19 15 12 20z"/>'), prev: svg('<path d="M15 5l-7 7 7 7"/>'), next: svg('<path d="M9 5l7 7-7 7"/>') };

    // ==========================================
    // 🖼️ POLAROİD KÂĞIDI (duvarda ve öne gelince aynı çizim)
    // ==========================================
    const RATIO = 1.216, IN = .055, SIZE = 1 - IN * 2;
    function paint(m, img, w) {
        const c = document.createElement('canvas'), h = Math.round(w * RATIO), g = c.getContext('2d'); c.width = w; c.height = h;
        const paper = g.createLinearGradient(0, 0, w, h); paper.addColorStop(0, '#fbf8f0'); paper.addColorStop(1, '#f1ebdf'); g.fillStyle = paper; g.fillRect(0, 0, w, h);
        g.globalAlpha = .035; for (let i = 0; i < w * 3; i++) { g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * w * .01, 1); } g.globalAlpha = 1;
        const p = w * IN, s = w * SIZE, top = p * 1.15;
        g.fillStyle = '#17130f'; g.fillRect(p, top, s, s);
        if (img && img.naturalWidth) { const k = Math.min(img.naturalWidth, img.naturalHeight); g.drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) * .55, k, k, p, top, s, s); }
        // Anında baskının sıcak, hafif soluk tonu
        g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255, 196, 130, .3)'; g.fillRect(p, top, s, s); g.globalCompositeOperation = 'lighten'; g.fillStyle = 'rgb(26, 20, 26)'; g.fillRect(p, top, s, s); g.globalCompositeOperation = 'source-over';
        const v = g.createRadialGradient(w / 2, top + s / 2, s * .35, w / 2, top + s / 2, s * .78); v.addColorStop(0, 'rgba(20,8,10,0)'); v.addColorStop(1, 'rgba(20,8,10,.34)'); g.fillStyle = v; g.fillRect(p, top, s, s);
        g.strokeStyle = 'rgba(60,45,35,.28)'; g.lineWidth = Math.max(1, w * .004); g.strokeRect(p, top, s, s);
        const y = top + s + (h - top - s) * .53; g.fillStyle = '#3c2a33'; g.textAlign = 'center'; g.textBaseline = 'middle';
        let f = w * .115; do { g.font = `600 ${f}px ${FONT}`; f *= .94; } while (g.measureText(m.title).width > s * .94 && f > 8);
        g.save(); g.translate(w / 2, y); g.rotate((rand(m.title.length + m.title.charCodeAt(0)) - .5) * .05); g.fillText(m.title, 0, 0); g.restore();
        return c;
    }
    // Ahşap mandal; kalbi olan fotoğrafta kırmızı kalpli
    function paintPeg(fav) {
        const c = document.createElement('canvas'); c.width = 64; c.height = 192; const g = c.getContext('2d');
        [[13, 18, 0], [33, 18, 1]].forEach(([x, w, k]) => { const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, k ? '#b98f5e' : '#dcb886'); l.addColorStop(.5, k ? '#d6b07b' : '#e8c997'); l.addColorStop(1, k ? '#8f6a41' : '#b88e5d'); g.fillStyle = l; g.beginPath(); g.moveTo(x + (k ? 0 : 4), 6); g.lineTo(x + w - (k ? 4 : 0), 6); g.lineTo(x + w, 60); g.lineTo(x + w, 178); g.quadraticCurveTo(x + w / 2, 190, x, 178); g.lineTo(x, 60); g.fill(); g.strokeStyle = 'rgba(95,60,28,.32)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { const q = x + 3 + i * 3.1; g.beginPath(); g.moveTo(q, 12); g.bezierCurveTo(q + 2, 60, q - 2, 120, q + 1, 176); g.stroke(); } });
        g.fillStyle = 'rgba(40,20,8,.65)'; g.fillRect(31, 8, 2, 174);
        for (let i = 0; i < 4; i++) { const y = 76 + i * 6, l = g.createLinearGradient(8, y, 56, y); l.addColorStop(0, '#5d5a58'); l.addColorStop(.35, '#efebe6'); l.addColorStop(.7, '#8f8a86'); l.addColorStop(1, '#3f3c3a'); g.strokeStyle = l; g.lineWidth = 4; g.beginPath(); g.moveTo(9, y); g.lineTo(55, y + 3); g.stroke(); }
        if (fav) { g.translate(32, 134); g.scale(2.1, 2.1); const l = g.createRadialGradient(-4, -7, 1, 0, 0, 16); l.addColorStop(0, '#ff7d8c'); l.addColorStop(1, '#a8152f'); g.fillStyle = l; g.shadowColor = 'rgba(50,0,10,.6)'; g.shadowBlur = 5; g.beginPath(); g.moveTo(0, 11); g.bezierCurveTo(-17, -1, -11, -15, 0, -7); g.bezierCurveTo(11, -15, 17, -1, 0, 11); g.fill(); }
        return c;
    }
    function paintWords(t) { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const words = t.split(/\s+/), lines = []; let f = 330; const fit = () => { lines.length = 0; g.font = `600 ${f}px ${FONT}`; let l = ''; words.forEach(w => { const n = l ? l + ' ' + w : w; if (g.measureText(n).width > 960 && l) { lines.push(l); l = w; } else l = n; }); lines.push(l); return lines.length * f * .9 < 490 && lines.every(x => g.measureText(x).width < 1000); }; while (!fit() && f > 40) f *= .93; lines.forEach((l, i) => g.fillText(l, 512, 262 + (i - (lines.length - 1) / 2) * f * .88)); return c; }

    // ==========================================
    // 🔦 GÖLGELENDİRİCİLER
    // ==========================================
    const HEAD = 'precision highp float; uniform vec2 uR; uniform float uS; uniform sampler2D uL; uniform float uRoom; uniform vec2 uPx;\n';
    const POS = `vec4 place(vec3 p) { return vec4((p.x - uR.x * .5) / (uR.x * .5), -(p.y - uS - uR.y * .5) / (uR.y * .5), 0., (${DEPTH}. - p.z) / ${DEPTH}.); }\n`;
    // Işık haritası: ledlerin duvardaki ışığı düşük çözünürlükte toplanır; eğimi ışığın geldiği yönü verir
    const LIT = `vec2 suv() { return gl_FragCoord.xy / uPx; }
        vec3 led(vec2 u) { vec3 c = texture2D(uL, u).rgb; c = c * (.75 + c * 1.500); return c / (1. + dot(c, vec3(.333)) * .55); }
        vec2 toward(vec2 u) { vec2 e = 9. / uR; float a = dot(texture2D(uL, u + vec2(e.x, 0.)).rgb - texture2D(uL, u - vec2(e.x, 0.)).rgb, vec3(1.)), b = dot(texture2D(uL, u + vec2(0., e.y)).rgb - texture2D(uL, u - vec2(0., e.y)).rgb, vec3(1.)); return vec2(a, b); }
        vec3 room() { return mix(vec3(.030, .032, .058), vec3(.62, .57, .52), uRoom); }
        float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        vec3 film(vec3 c) { c = c * 1.25; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); vec2 q = suv() - .5; c *= 1. - dot(q, q) * .62; return pow(clamp(c, 0., 1.), vec3(.4545)) + (grain(gl_FragCoord.xy) - .5) * .018; }\n`;
    const SH = {
        // Tuğla dokusu bir kez üretilir: yön (rg), renk farkı (b), çukurluk (a)
        bake: ['attribute vec2 a; varying vec2 v; void main() { v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }', `precision highp float; varying vec2 v;
            float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
            float n2(vec2 p, vec2 per) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(mod(i, per)), h2(mod(i + vec2(1., 0.), per)), f.x), mix(h2(mod(i + vec2(0., 1.), per)), h2(mod(i + 1., per)), f.x), f.y); }
            float fbm(vec2 u, float s) { float r = 0., a = .5; for (int i = 0; i < 5; i++) { r += a * n2(u * s, vec2(s)); s *= 2.; a *= .5; } return r; }
            vec2 cell(vec2 u, out vec2 id) { vec2 q = u * vec2(4., 12.); q.x += .5 * mod(floor(q.y), 2.); id = vec2(mod(floor(q.x), 4.), floor(q.y)); return fract(q); }
            float height(vec2 u) { vec2 w = u + (vec2(fbm(u, 24.), fbm(u + .37, 24.)) - .5) * .008; vec2 id; vec2 f = cell(w, id); vec2 d = min(f, 1. - f) * vec2(3., 1.); float e = min(d.x, d.y), r = h2(id + 3.1); float b = smoothstep(.02, .17, e) * (.72 + .28 * r); float rough = fbm(u + r, 32.); b += (rough - .5) * .30 + (fbm(u, 128.) - .5) * .14; b -= smoothstep(.70, .80, fbm(u + .61, 16.)) * .35; return b; }
            void main() { float e = 1. / 1024.; float h = height(v), x = height(v + vec2(e, 0.)), y = height(v + vec2(0., e)); vec2 id; cell(v, id); vec2 n = vec2(h - x, h - y) * 4.2; gl_FragColor = vec4(clamp(n * .5 + .5, 0., 1.), h2(id + 9.7) * .5 + fbm(v, 8.) * .5, clamp(h, 0., 1.)); }`],
        wall: ['attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }', HEAD + LIT + `uniform sampler2D uW;
            void main() { vec2 u = suv(), p = vec2(u.x * uR.x, (1. - u.y) * uR.y + uS); vec4 t = texture2D(uW, p / 372.); vec2 n = t.rg * 2. - 1.; n.y = -n.y;
                float big = texture2D(uW, p / 2300.).b; vec3 alb = mix(vec3(.60, .53, .47), vec3(.80, .74, .68), t.a) * (.80 + .26 * t.b) * (.84 + .3 * big);
                vec2 g = toward(u); float m = length(g); vec2 d = g / (m + .012); float side = clamp(m * 3.2, 0., 1.);
                vec3 N = normalize(vec3(n * 1.5, 1.)); float lit = max(0., dot(N, normalize(vec3(d * side * 1.5, .62)))); float win = max(0., dot(N, normalize(vec3(-.55, .62, .62))));
                float ao = .5 + .5 * smoothstep(.1, .62, t.a); vec3 c = alb * ao * (room() * win * 1.05 + led(u) * lit * 1.2); gl_FragColor = vec4(film(c), 1.); }`],
        light: ['attribute vec4 a; attribute vec4 c; varying vec2 v; varying vec3 k; uniform vec2 uR; uniform float uS;\n' + POS + 'void main() { v = a.zw; k = c.rgb * c.a; gl_Position = place(vec3(a.xy + a.zw * 270., 0.)); }', 'precision highp float; varying vec2 v; varying vec3 k; void main() { float d = length(v); float w = max(0., 1. - d * d); float r = d * 270.; gl_FragColor = vec4(k * w * w * .20 / (1. + r * r / 2400.), 1.); }'],
        shade: ['attribute vec2 a; varying vec2 v; uniform vec2 uR; uniform float uS; uniform vec4 uB; uniform vec3 uT;\n' + POS + 'void main() { v = a * (uB.zw + uT.y * 2.2); float s = sin(uT.x), c = cos(uT.x); gl_Position = place(vec3(uB.xy + vec2(v.x * c + v.y * s, -v.x * s + v.y * c), 0.)); }', 'precision highp float; varying vec2 v; uniform vec4 uB; uniform vec3 uT; float f(float x) { return .5 + .5 * clamp(x, -1., 1.) * (1.5 - .5 * x * x * step(abs(x), 1.) - .5 * step(1., abs(x))); } void main() { vec2 q = (uB.zw - abs(v)) / (uT.y * 1.6); gl_FragColor = vec4(.02, .008, .012, f(q.x) * f(q.y) * uT.z); }'],
        rope: ['attribute vec4 a; varying vec2 v; uniform vec2 uR; uniform float uS; uniform vec4 uO;\n' + POS + 'attribute vec2 n; void main() { v = vec2(a.z, a.w); gl_Position = place(vec3(a.xy + n * a.z * uO.z + uO.xy, 6.)); }', HEAD + LIT + 'varying vec2 v; uniform vec4 uO; void main() { if (uO.w > 0.) { float s = 1. - v.x * v.x; gl_FragColor = vec4(.02, .008, .012, s * s * uO.w); return; } float t = sin(v.y * 1.25 + v.x * 1.9); float r = sqrt(max(0., 1. - v.x * v.x)); vec3 alb = mix(vec3(.085, .05, .03), vec3(.30, .18, .10), t * .5 + .5); vec3 l = led(suv()); gl_FragColor = vec4(film(alb * (.25 + r) * (room() + l * 1.3) + l * pow(r, 9.) * .10), 1.); }'],
        photo: ['attribute vec2 a; varying vec2 v; varying vec3 n; uniform vec2 uR; uniform float uS; uniform vec4 uB; uniform vec4 uA; uniform vec4 uK;\n' + POS + `void main() { v = a; vec2 l = vec2((a.x - .5) * uB.z, uK.x + a.y * uB.w); float bend = uK.y * a.y * a.y, cup = uK.z * (a.x - .5) * (a.x - .5) * 4. * a.y; float ph = uA.y; vec3 p = vec3(l.x * cos(uA.z * a.y), l.y * cos(ph), l.y * sin(ph) + bend + cup + l.x * sin(uA.z * a.y) + uK.w);
                n = normalize(vec3(-sin(uA.z * a.y) - uK.z * 8. * (a.x - .5) * a.y / uB.z, sin(ph) + 2. * uK.y * a.y / uB.w, 1.)); float s = sin(uA.x), c = cos(uA.x); n.xy = vec2(n.x * c + n.y * s, n.x * s - n.y * c); gl_Position = place(vec3(uB.xy + vec2(p.x * c + p.y * s, -p.x * s + p.y * c), p.z)); }`, HEAD + LIT + `varying vec2 v; varying vec3 n; uniform sampler2D uT; uniform float uDev; uniform vec4 uA;
            void main() { vec3 alb = pow(texture2D(uT, v).rgb, vec3(2.2)); vec2 q = (v - vec2(${IN}, ${(IN * 1.15 / RATIO).toFixed(4)})) / vec2(${SIZE}, ${(SIZE / RATIO).toFixed(4)}); float pic = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.);
                vec3 raw = vec3(.045, .06, .052); alb = mix(alb, mix(raw, mix(vec3(dot(alb, vec3(.3, .6, .1))), alb, smoothstep(.45, 1., uDev)), smoothstep(0., .8, uDev)), pic);
                vec2 u = suv(); vec2 g = toward(u); vec2 d = g / (length(g) + .02); vec3 N = normalize(n); float face = clamp(.80 + dot(N.xy, d) * 1.3, .2, 1.6); vec3 l = led(u) * 1.25 + led(u + vec2(0., .05)) * .30 + vec3(.055, .040, .028) * (1. - uRoom); vec3 c = alb * (room() * clamp(.92 + dot(N.xy, vec2(-.5, .6)), .3, 1.4) + l * face + vec3(.02, .016, .014));
                float s = (v.x * .8 + v.y * .55) - .62 - N.x * 1.7 + N.y * 1.4; float sheen = exp(-s * s * 26.) * .075 + exp(-pow(s + .3, 2.) * 160.) * .04; c += pic * (sheen * (room() * 1.3 + l * .9) + led(u + vec2(N.x * .3, .06 + N.y * .2)) * .028);
                float edge = min(min(v.x, 1. - v.x) * ${RATIO}, min(v.y, 1. - v.y)); c *= .82 + .18 * smoothstep(0., .012, edge); gl_FragColor = vec4(film(c), 1.); }`],
        peg: ['attribute vec2 a; varying vec2 v; uniform vec2 uR; uniform float uS; uniform vec4 uB; uniform float uT;\n' + POS + 'void main() { v = a * .5 + .5; vec2 l = a * uB.zw; float s = sin(uT), c = cos(uT); gl_Position = place(vec3(uB.xy + vec2(l.x * c + l.y * s, -l.x * s + l.y * c), 16.)); }', HEAD + LIT + 'varying vec2 v; uniform sampler2D uTx; void main() { vec4 t = texture2D(uTx, v); if (t.a < .02) discard; vec3 alb = pow(t.rgb / max(t.a, .001), vec3(2.2)); gl_FragColor = vec4(film(alb * (room() + led(suv()) * 1.1)) * t.a, t.a); }'],
        words: ['attribute vec2 a; varying vec2 v; uniform vec2 uR; uniform float uS; uniform vec4 uB;\n' + POS + 'void main() { v = a * .5 + .5; gl_Position = place(vec3(uB.xy + a * uB.zw, 0.)); }', HEAD + LIT + 'varying vec2 v; uniform sampler2D uTx; uniform sampler2D uW; void main() { float t = texture2D(uTx, v).a; vec2 u = suv(), p = vec2(u.x * uR.x, (1. - u.y) * uR.y + uS); float h = texture2D(uW, p / 372.).a; t *= mix(.62, 1., smoothstep(.12, .55, h + .12)); float halo = texture2D(uTx, v, 4.5).a; float dark = 1. - uRoom; vec3 chalk = vec3(.93, .88, .82) * (room() + led(u)); vec3 ink = vec3(.72, 1., .80) * dark * 2.6; vec3 c = film(mix(chalk, ink, dark * .9)); float k = t * mix(.72, .95, dark); gl_FragColor = vec4(c * k + vec3(.16, .36, .22) * halo * dark * .8 * (1. - k), k); }'],
        bulb: ['attribute vec4 a; attribute vec4 c; varying vec2 v; varying vec4 k; uniform vec2 uR; uniform float uS; uniform float uZ;\n' + POS + 'void main() { v = a.zw; k = c; gl_Position = place(vec3(a.xy + a.zw * uZ, 9.)); }', 'precision highp float; varying vec2 v; varying vec4 k; uniform float uZ; void main() { float d = length(v * vec2(1.25, 1.)); if (uZ < 10.) { float g = smoothstep(1., .72, d); float hot = exp(-d * d * 3.4); vec3 c = mix(vec3(.23, .19, .15), k.rgb * .95, min(1., k.a)) + vec3(1., .93, .78) * hot * k.a * 1.1 + smoothstep(.35, .0, length(v - vec2(-.35, -.4))) * .22; gl_FragColor = vec4(min(c, 1.) * g, g); } else { float r = length(v); float w = max(0., 1. - r); gl_FragColor = vec4(k.rgb * k.a * (w * w * w * .34 + exp(-r * r * 90.) * .55), 0.); } }']
    };

    // ==========================================
    // 🧵 SAHNE: ip (Verlet) + fotoğraf (sarkaç)
    // ==========================================
    let W = null; // açık duvar
    function layout(w, h, mem, old) {
        const cols = w < 560 ? 2 : w < 900 ? 3 : w < 1300 ? 4 : 5, pw = Math.min(210, w * (cols === 2 ? .385 : .74 / cols)), ph = pw * RATIO, gap = ph + 90, ropes = [], photos = [], bulbs = [], rows = Math.max(1, Math.ceil(mem.length / cols));
        let y = 142;
        for (let r = 0; r < rows; r++) {
            const N = Math.max(26, Math.round(w / 15)), a = { x: -26, y: y + (rand(r + 1) - .5) * 26 }, b = { x: w + 26, y: y + (rand(r + 40) - .5) * 26 }, seg = Math.hypot(b.x - a.x, b.y - a.y) * 1.034 / (N - 1), p = [];
            for (let i = 0; i < N; i++) { const k = i / (N - 1); p.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 26, px: 0, py: 0, w: i && i < N - 1 ? 1 : 0, ax: 0 }); }
            p.forEach(q => { q.px = q.x; q.py = q.y; });
            const rope = { p, seg, i: ropes.length }; ropes.push(rope);
            const row = mem.slice(r * cols, r * cols + cols);
            row.forEach((m, k) => {
                const at = row.length < cols && row.length === 1 ? .5 : (k + .5) / row.length + (row.length === 2 ? (k ? -.005 : .005) : 0), x = at * w + (rand(r * 7 + k) - .5) * w * .035, n = clamp(Math.round((x - a.x) / (b.x - a.x) * (N - 1)), 1, N - 2);
                p[n].w = 1 / 5; const o = old && old.find(q => q.id === m.id);
                photos.push({ id: m.id, m, rope, n, th: o ? o.th : 0, vt: 0, ph: .05, vp: 0, tw: 0, vw: 0, rest: (rand(r * 13 + k * 5 + 2) - .5) * .11, bend: 3 + rand(k + r * 3) * 9, cup: 2 + rand(k * 3 + r) * 5, dev: o ? o.dev : 1, tex: o ? o.tex : null, big: o ? o.big : null, img: o ? o.img : null, key: o ? o.key : '', lx: 0, vx: 0 });
            });
            const every = 2; for (let i = 1; i < N - 1; i += every) { if (row.length && photos.some(q => q.rope === rope && Math.abs(q.n - i) < 1)) continue; bulbs.push({ rope, n: i + rand(i + r * 91) * .8, dx: (rand(i * 3 + r) - .5) * 9, dy: 5 + rand(i * 5 + r) * 4, s: rand(i * 11 + r * 17) }); }
            y += gap;
        }
        // Duvarın sonunda ledden bir kalp ve içindeki yazı
        const R = Math.min(w * .40, 190), cy = y + R * .78, H = [], M = 72; for (let i = 0; i <= M; i++) { const t = i / M * Math.PI * 2; H.push({ x: w / 2 + R * Math.pow(Math.sin(t), 3) + (rand(i) - .5) * 3, y: cy - R * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16.5 + (rand(i + 9) - .5) * 3, w: 0 }); }
        H[M] = { ...H[0] }; const heart = { p: H, still: true }; ropes.push(heart); const A = [0]; for (let i = 1; i <= M; i++) A.push(A[i - 1] + Math.hypot(H[i].x - H[i - 1].x, H[i].y - H[i - 1].y)); for (let i = 0, n = Math.round(A[M] / 34), j = 0; i < n; i++) { const t = (i + .5) / n * A[M]; while (A[j + 1] < t) j++; bulbs.push({ rope: heart, n: j + (t - A[j]) / (A[j + 1] - A[j]), dx: 0, dy: 2, s: rand(i * 7), heart: true }); }
        bulbs.forEach((b, i) => { b.order = i / bulbs.length; });
        return { ropes, photos, bulbs, pw, ph, words: { x: w / 2, y: cy - R * .02, w: R * .78, h: R * .39 }, height: cy + R + 150 };
    }
    function step(S, dt, wind) {
        const g = S.g, d = S.drag;
        S.ropes.forEach(r => {
            if (r.still) return;
            for (const q of r.p) { if (!q.w) continue; const vx = (q.x - q.px) * .994, vy = (q.y - q.py) * .994; q.px = q.x; q.py = q.y; q.x += vx + g[0] * dt * dt; q.y += vy + g[1] * dt * dt; }
            if (d && d.on && d.ph.rope === r) { const p = d.ph, q = r.p[p.n], s = Math.sin(p.th), c = Math.cos(p.th), tx = d.x - (d.lx * c + d.ly * s), ty = d.y - (-d.lx * s + d.ly * c); q.x += (tx - q.x) * .10; q.y += (ty - q.y) * .06; }
            for (let k = 0; k < 18; k++) for (let i = 0; i < r.p.length - 1; i++) { const a = r.p[k % 2 ? r.p.length - 2 - i : i], b = r.p[k % 2 ? r.p.length - 1 - i : i + 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, s = a.w + b.w; if (!s || l < r.seg) continue; const e = (l - r.seg) / l / s; a.x += dx * e * a.w; a.y += dy * e * a.w; b.x -= dx * e * b.w; b.y -= dy * e * b.w; }
        });
        S.photos.forEach((p, i) => {
            const q = p.rope.p[p.n], L = S.ph * .62, vx = (q.x - q.px) / dt, ax = clamp((vx - p.vx) / dt, -9000, 9000); p.vx = vx;
            const held = d && d.on && d.ph === p;
            if (held) { const t = Math.atan2(d.x - q.x, Math.max(14, d.y - q.y)) - Math.atan2(d.lx, Math.max(14, d.ly)); p.vt += ((clamp(t, -1.25, 1.25) - p.th) * 420 - p.vt * 26) * dt; p.vp += ((.22 - p.ph) * 90 - p.vp * 12) * dt; p.vw += ((clamp(d.lx / S.pw, -.5, .5) * -.7 - p.tw) * 80 - p.vw * 9) * dt; }
            else { const w = wind * (Math.sin(S.t * .7 + i * 1.7) + Math.sin(S.t * 1.31 + i * 2.9) * .6); p.vt += ((g[0] * Math.cos(p.th - p.rest) - g[1] * Math.sin(p.th - p.rest)) / L - ax / L * Math.cos(p.th) * .8 - p.vt * .85 + w * .32) * dt; p.vp += (-(p.ph - .045) * g[1] / L * .8 - p.vp * 1.5 + w * .22 + S.gz * .004) * dt; p.vw += (-p.tw * 30 - p.vw * 1.6 + w * .5 - p.vt * p.ph * 2) * dt; }
            p.vt = clamp(p.vt, -14, 14); p.th = clamp(p.th + p.vt * dt, -1.5, 1.5); p.ph += clamp(p.vp, -9, 9) * dt; p.tw = clamp(p.tw + p.vw * dt, -.7, .7);
            if (p.ph < .012) { p.ph = .012; p.vp = Math.abs(p.vp) * .34; } if (p.ph > 1) { p.ph = 1; p.vp *= -.2; }
        });
        S.t += dt;
    }

    // ==========================================
    // 🎥 ÇİZİM
    // ==========================================
    function engine(canvas) {
        const gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) return null;
        const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
        const P = {}; for (const k in SH) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'precision highp float;\n' + SH[k][0])); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, SH[k][1])); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + gl.getProgramInfoLog(p)); P[k] = { p, u: {}, a: {} }; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; P[k].u[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; P[k].a[n] = gl.getAttribLocation(p, n); } }
        const buf = (d, t) => { const b = gl.createBuffer(); gl.bindBuffer(t || gl.ARRAY_BUFFER, b); gl.bufferData(t || gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
        const quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), grid = [], idx = [], GX = 6, GY = 10;
        for (let y = 0; y <= GY; y++) for (let x = 0; x <= GX; x++) grid.push(x / GX, y / GY);
        for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const i = y * (GX + 1) + x; idx.push(i, i + 1, i + GX + 1, i + 1, i + GX + 2, i + GX + 1); }
        const gridB = buf(new Float32Array(grid)), idxB = buf(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER), dyn = gl.createBuffer(), dyn2 = gl.createBuffer();
        const tex = (src, o = {}) => { const t = o.t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (src.length === 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, src[0], src[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); const w = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (o.mip && src.length !== 2) gl.generateMipmap(gl.TEXTURE_2D); return t; };
        const target = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
        const attr = (loc, b, n, stride = 0, off = 0) => { if (loc === undefined || loc < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off); };
        let cur = null, w = 0, h = 0, S = null, room = 0, px = [1, 1]; const on = new Set();
        const bind = (t, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
        const use = (k) => { cur = P[k]; for (const i of on) gl.disableVertexAttribArray(i); on.clear(); Object.values(cur.a).forEach(i => on.add(i)); gl.useProgram(cur.p); const u = cur.u; if (u.uR) gl.uniform2f(u.uR, w, h); if (u.uS) gl.uniform1f(u.uS, S.scroll); if (u.uRoom) gl.uniform1f(u.uRoom, room); if (u.uPx) gl.uniform2f(u.uPx, px[0], px[1]); if (u.uL) { bind(light, 0); gl.uniform1i(u.uL, 0); } if (u.uW) { bind(wall, 1); gl.uniform1i(u.uW, 1); } return u; };
        // Duvar dokusu
        const wall = tex([1024, 1024], { rep: true }), wf = target(wall); S = { scroll: 0 }; gl.viewport(0, 0, 1024, 1024); use('bake'); attr(cur.a.a, quad, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindTexture(gl.TEXTURE_2D, wall); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.deleteFramebuffer(wf);
        const light = tex([4, 4]); let lf = target(light), lw = 4, lh = 4; const pegs = [false, true].map(f => tex(paintPeg(f), {})); let words = null;
        const near = (y, m) => y > S.scroll - m && y < S.scroll + h + m;
        function resize(a, b, dpr) { w = a; h = b; canvas.width = Math.round(a * dpr); canvas.height = Math.round(b * dpr); lw = Math.ceil(a / 4); lh = Math.ceil(b / 4); tex([lw, lh], { t: light }); }
        const at = (b) => { const i = Math.min(b.rope.p.length - 2, Math.floor(b.n)), f = b.n - i, p = b.rope.p[i], q = b.rope.p[i + 1]; return [p.x + (q.x - p.x) * f + b.dx, p.y + (q.y - p.y) * f + b.dy]; };
        const CORN = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];
        function draw(scene, power, roomNow) {
            S = scene; room = roomNow; const vis = S.bulbs.map((b, i) => [at(b), power(b, i)]).filter(([p]) => near(p[1], 280)), a = new Float32Array(vis.length * 48);
            let o = 0; vis.forEach(([p, k]) => { for (let c = 0; c < 12; c += 2) { a.set([p[0], p[1], CORN[c], CORN[c + 1], 1, .69, .42, k], o); o += 8; } });
            gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
            const bulbs = (n) => { attr(cur.a.a, dyn, 4, 32, 0); attr(cur.a.c, dyn, 4, 32, 16); gl.drawArrays(gl.TRIANGLES, 0, vis.length * 6); };
            gl.bindFramebuffer(gl.FRAMEBUFFER, lf); gl.viewport(0, 0, lw, lh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use('light'); bulbs();
            gl.bindFramebuffer(gl.FRAMEBUFFER, null); px = [canvas.width, canvas.height]; gl.viewport(0, 0, px[0], px[1]); gl.disable(gl.BLEND);
            let u = use('wall'); attr(cur.a.a, quad, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
            if (words && near(S.words.y, 200)) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use('words'); bind(words, 2); gl.uniform1i(u.uTx, 2); gl.uniform4f(u.uB, S.words.x, S.words.y, S.words.w, S.words.h); attr(cur.a.a, quad, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
            // Gölgeler: fotoğraf duvardan uzaklaştıkça kayar ve yumuşar
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); u = use('shade'); attr(cur.a.a, quad, 2);
            const seen = S.photos.filter(p => !p.away && near(p.rope.p[p.n].y + S.ph / 2, S.ph + 60));
            seen.forEach(p => { const q = p.rope.p[p.n], s = Math.sin(p.th), c = Math.cos(p.th), lift = 8 + Math.sin(p.ph) * S.ph * .62, mid = S.ph * .5 + 6; [[lift * .9 + 5, lift * 1.1 + 7, .5], [1.500, 3, .42]].forEach(([off, blur, al]) => { gl.uniform4f(u.uB, q.x + mid * s + off * .28 * (room * 1.6 - .2), q.y + mid * c + off, S.pw / 2, S.ph / 2 * Math.cos(p.ph)); gl.uniform3f(u.uT, p.th, blur, al); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); });
            // İpler
            const v = [], cuts = []; S.ropes.forEach(r => { const Q = r.p; if (!near(Q[0].y, r.still ? 480 : 140)) return; let al = 0; const st = v.length / 6; Q.forEach((p, i) => { const b = Q[Math.max(0, i - 1)], c = Q[Math.min(Q.length - 1, i + 1)], dx = c.x - b.x, dy = c.y - b.y, l = Math.hypot(dx, dy) || 1; if (i) al += Math.hypot(p.x - b.x, p.y - b.y); v.push(p.x, p.y, -1, al, -dy / l, dx / l, p.x, p.y, 1, al, -dy / l, dx / l); }); cuts.push([st, v.length / 6 - st]); });
            gl.bindBuffer(gl.ARRAY_BUFFER, dyn2); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); u = use('rope'); attr(cur.a.a, dyn2, 4, 24, 0); attr(cur.a.n, dyn2, 2, 24, 16);
            [[1.500, 8, 5, .42], [0, 0, 1.3, 0]].forEach(x => { gl.uniform4f(u.uO, ...x); cuts.forEach(([s, n]) => gl.drawArrays(gl.TRIANGLE_STRIP, s, n)); });
            // Fotoğraflar ve mandallar
            if (S.drag) seen.sort((a, b) => (a === S.drag.ph) - (b === S.drag.ph));
            seen.forEach(p => {
                const q = p.rope.p[p.n]; if (p.tex) { gl.disable(gl.BLEND); u = use('photo'); bind(p.tex, 2); gl.uniform1i(u.uT, 2); gl.uniform4f(u.uB, q.x, q.y, S.pw, S.ph); gl.uniform4f(u.uA, p.th, p.ph, p.tw, 0); gl.uniform4f(u.uK, 5, p.bend, p.cup, 7); gl.uniform1f(u.uDev, p.dev); attr(cur.a.a, gridB, 2); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxB); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); gl.enable(gl.BLEND); }
            });
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use('peg'); attr(cur.a.a, quad, 2);
            S.photos.forEach(p => { const q = p.rope.p[p.n]; if (!near(q.y, 60)) return; const k = S.pw / 150; bind(pegs[p.m.fav ? 1 : 0], 2); gl.uniform1i(u.uTx, 2); gl.uniform1f(u.uT, p.th * .55 + p.rest * .8); gl.uniform4f(u.uB, q.x, q.y + 6 * k, 7.4 * k, 20 * k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
            u = use('bulb'); gl.uniform1f(u.uZ, 4.4); bulbs(); gl.uniform1f(u.uZ, 62); bulbs();
        }
        return { gl, draw, resize, photo: (p, c) => { p.tex = tex(c, { t: p.tex }); }, words: (t) => { const c = paintWords(t); words = tex(c, { t: words, mip: true }); }, free: (p) => { if (p.tex) gl.deleteTexture(p.tex); }, kill: () => { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } };
    }

    // ==========================================
    // 🚪 DUVARI AÇ, IŞIKLARI YAK
    // ==========================================
    const load = (src) => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    async function fill(fresh) {
        const me = W; if (!me) return;
        try { await Promise.race([document.fonts.load(`600 40px ${FONT}`), new Promise(r => setTimeout(r, 1800))]); } catch (e) { }
        if (W !== me) return; me.E.words(conf().msg);
        // Görünenler önce
        for (const p of me.S.photos.slice()) { const key = p.m.src.length + p.m.src.slice(-24) + p.m.title; if (p.key === key && p.tex) continue; const img = p.img && p.key.startsWith(p.m.src.length + p.m.src.slice(-24)) ? p.img : await load(p.m.src); if (W !== me) return; p.img = img; p.key = key; p.big = null; me.E.photo(p, paint(p.m, img, 360)); if (fresh && p.id === fresh) { p.dev = 0; const q = p.rope.p[p.n]; me.scroll.scrollTo({ top: q.y - me.h * .3, behavior: me.calm ? 'auto' : 'smooth' }); p.vt = 3; } }
    }
    function build(fresh) {
        const box = W.root, w = box.clientWidth, h = box.clientHeight, old = W.S, mem = O2.usMemories();
        W.w = w; W.h = h; W.S = Object.assign(layout(w, h, mem, old && old.photos), { t: 0, scroll: W.scroll.scrollTop, g: [0, G], gz: 0, drag: null });
        if (old) old.photos.forEach(p => { if (!W.S.photos.some(q => q.id === p.id)) W.E.free(p); });
        for (let i = 0; i < 260; i++) step(W.S, STEP, 0); W.S.photos.forEach(p => { p.vt = p.vp = 0; });
        W.E.resize(w, h, Math.min(2, window.devicePixelRatio || 1)); W.pad.style.height = `${W.S.height}px`;
        W.list.innerHTML = W.S.photos.map(p => `<button onclick="O2.wallOpen('${p.id}')">${esc(p.m.title)}</button>`).join('');
        fill(fresh);
    }
    function power(b, i) {
        const t = W.S.t, m = conf0.mode, born = clamp((W.life - .7 - b.order * 2.2) * 5, 0, 1); let k = 1;
        if (!W.calm) { if (m === 1) k = .55 + .45 * Math.sin(t * 1.500 + b.order * 5); else if (m === 2) k = .42 + .58 * Math.pow(.5 + .5 * Math.sin(t * (1.1 + b.s * 2.3) + b.s * 40), 2); else if (m === 3) { const x = t * 1.05 % 1, q = (c, s) => Math.exp(-((x - c) ** 2) / s); k = .5 + .62 * (q(.12, .003) + q(.34, .005) * .75); } }
        return born * k * (.93 + b.s * .12) * (b.heart ? .4 : 1);
    }
    let conf0 = conf();
    function loop(now) {
        const me = W; if (!me) return; if (!me.root.isConnected) return shut(true);
        me.raf = requestAnimationFrame(loop); if (document.hidden) { me.last = now; return; }
        const dt = Math.min(.05, (now - me.last) / 1000 || 0), S = me.S; me.last = now; me.life += dt; me.acc += dt;
        const y = me.scroll.scrollTop, v = y - S.scroll; S.scroll = y;
        if (Math.abs(v) > .5) S.photos.forEach((p, i) => { p.vp += clamp(Math.abs(v), 0, 40) * .011; p.vt += clamp(v, -40, 40) * .0035 * (i % 2 ? 1 : -1); });
        S.g[0] += (me.gx - S.g[0]) * .2; S.g[1] += (me.gy - S.g[1]) * .2; S.gz = me.gz;
        while (me.acc >= STEP) { step(S, STEP, me.calm ? 0 : 1); me.acc -= STEP; }
        const want = me.life < .5 ? 1 : conf0.room ? 1 : 0; me.room += (want - me.room) * Math.min(1, dt * 2.6);
        S.photos.forEach(p => { if (p.dev < 1 && p.tex) p.dev = Math.min(1, p.dev + dt / 7); });
        me.E.draw(S, power, me.room);
    }
    window.openPolaroidWall = () => {
        if (W) return;
        const host = document.getElementById('o2-us'); if (!host || !O2.usMemories) return oldOpen();
        const root = document.createElement('div'); root.className = 'pw'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Polaroid duvarı');
        root.innerHTML = `<canvas class="pw-c" aria-hidden="true"></canvas><div class="pw-s"><div class="pw-pad"></div><div class="pw-list"></div></div><button class="us-x" onclick="O2.back()" aria-label="Kapat">${IC.x}</button>
            <nav class="pw-bar"><button id="pw-lamp" onclick="O2.wallLamp()">${IC.lamp}<span></span></button><button onclick="O2.wallMode()">${IC.led}<span>Işıklar</span></button><button onclick="O2.wallPlay()">${IC.play}<span>Oynat</span></button>${navigator.maxTouchPoints > 0 && window.DeviceMotionEvent ? `<button id="pw-tilt" onclick="O2.wallTilt()">${IC.tilt}<span>Salla</span></button>` : ''}<button onclick="O2.usMemory()">${IC.plus}<span>Ekle</span></button></nav>`;
        host.appendChild(root); const canvas = root.querySelector('canvas'); let E = null; try { E = engine(canvas); } catch (e) { console.warn('Duvar çizilemedi:', e); }
        if (!E) { root.remove(); return oldOpen(); }
        conf0 = conf(); W = { root, E, scroll: root.querySelector('.pw-s'), pad: root.querySelector('.pw-pad'), list: root.querySelector('.pw-list'), life: 0, acc: 0, last: performance.now(), room: 1, gx: 0, gy: G, gz: 0, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (W && W.root === root) shut(true); });
        if (O2.markLayer) O2.markLayer(); build(); lampLabel(); touch(); W.raf = requestAnimationFrame(loop);
        W.onsize = () => { if (W && (W.root.clientWidth !== W.w || W.root.clientHeight !== W.h)) build(); }; window.addEventListener('resize', W.onsize);
        if (!localStorage.getItem('dilala_duvar_ipucu')) { localStorage.setItem('dilala_duvar_ipucu', '1'); setTimeout(() => W && O2.usSay('Yana çek sallansın, dokun yanına gelsin'), 3400); }
    };
    function shut(quiet) { const w = W; if (!w) return; W = null; cancelAnimationFrame(w.raf); clearTimeout(w.show); window.removeEventListener('resize', w.onsize); window.removeEventListener('devicemotion', motion); if (!quiet) w.E.kill(); w.root.remove(); }
    window.closePolaroidWall = () => { if (W) return shut(); const o = document.getElementById('polaroid-wall-screen'); if (o) o.style.display = 'none'; };
    O2.usWallRefresh = (id) => { if (!W) return; const f = W.F && W.F.id; if (f) drop(true); const had = W.S.photos.some(p => p.id === id); build(had ? '' : id); };

    // ---------- Dokunma: yana çek → sallanır, dokun → öne gelir ----------
    function touch() {
        const s = W.scroll, at = (e) => { const r = s.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top + W.S.scroll]; };
        const hit = (x, y) => { const S = W.S; for (const p of S.photos.slice().reverse()) { if (p.away) continue; const q = p.rope.p[p.n], dx = x - q.x, dy = y - q.y, a = Math.sin(p.th), c = Math.cos(p.th), lx = dx * c - dy * a, ly = dx * a + dy * c; if (Math.abs(lx) < S.pw / 2 + 4 && ly > -16 && ly < S.ph + 10) return { ph: p, lx, ly }; } return null; };
        s.addEventListener('pointerdown', (e) => { const [x, y] = at(e), h = hit(x, y); if (h) W.S.drag = { ...h, x, y, x0: x, y0: y, t: performance.now(), on: false, id: e.pointerId }; else if (Math.abs(x - W.S.words.x) < W.S.words.w && Math.abs(y - W.S.words.y) < W.S.words.h * 1.3) W.tapWords = [x, y]; });
        s.addEventListener('pointermove', (e) => { const d = W && W.S.drag; if (!d || d.id !== e.pointerId) return; [d.x, d.y] = at(e); if (!d.on && Math.hypot(d.x - d.x0, d.y - d.y0) > 7) { d.on = true; buzz(8); try { s.setPointerCapture(e.pointerId); } catch (x) { } } });
        const up = (e) => { if (!W) return; const d = W.S.drag; W.S.drag = null; if (d && !d.on && e.type === 'pointerup' && performance.now() - d.t < 600) take(d.ph); else if (W.tapWords && e.type === 'pointerup') { const [x, y] = at(e); if (Math.hypot(x - W.tapWords[0], y - W.tapWords[1]) < 8) O2.wallWords(); } W.tapWords = null; };
        s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    }
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    function motion(e) { const a = e.accelerationIncludingGravity; if (!W || !a || a.x === null) return; const k = (ios ? 1 : -1) * G / 9.81; W.gx = clamp(a.x * k, -2 * G, 2 * G); W.gy = clamp(-a.y * k, G * .45, 2.4 * G); W.gz = clamp(a.z * k, -G, G); }
    O2.wallTilt = async () => {
        if (W.tilt) { W.tilt = false; window.removeEventListener('devicemotion', motion); W.gx = W.gz = 0; W.gy = G; O2.usSay('Duvar yine sabit'); }
        else { try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') { O2.usSay('Hareket izni verilmedi'); return; } } catch (e) { O2.usSay('Hareket izni alınamadı'); return; } if (!W) return; W.tilt = true; window.addEventListener('devicemotion', motion); O2.usSay('Telefonunu eğ ya da salla'); }
        document.getElementById('pw-tilt').classList.toggle('on', W.tilt);
    };
    const lampLabel = () => { const b = document.getElementById('pw-lamp'); if (b) { b.classList.toggle('on', !!conf0.room); b.querySelector('span').textContent = conf0.room ? 'Lamba açık' : 'Lamba'; } };
    O2.wallLamp = () => { conf0.room = conf0.room ? 0 : 1; keep({ room: conf0.room }); lampLabel(); buzz(15); };
    O2.wallMode = () => { conf0.mode = (conf0.mode + 1) % MODES.length; keep({ mode: conf0.mode }); O2.usSay(MODES[conf0.mode]); };
    O2.wallWords = () => O2.usSheet('Duvardaki yazı', `<textarea id="us-wt" class="us-paper" rows="2" maxlength="60">${esc(conf().msg)}</textarea><p class="us-hint">Kalbin içine yazılır. Lambayı kapatınca karanlıkta parlar.</p><button class="us-go" onclick="O2.wallWordsSave()">Duvara yaz</button>`);
    O2.wallWordsSave = () => { const t = document.getElementById('us-wt').value.trim().replace(/\s+/g, ' ') || 'İyi ki biz'; keep({ msg: t }); O2.usSheetClose(); if (W) W.E.words(t); };

    // ==========================================
    // 💌 ÖNE GELEN POLAROİD: elle çevrilir
    // ==========================================
    function rect(p) { const S = W.S, q = p.rope.p[p.n], m = S.ph / 2 + 5; return { x: q.x + m * Math.sin(p.th), y: q.y - S.scroll + m * Math.cos(p.th), r: -p.th * 57.3, s: S.pw }; }
    function take(p) {
        if (!W || W.F) return; const w = Math.min(W.w * .84, (W.h - 250) / RATIO, 440), r = rect(p), f = document.createElement('div'); f.className = 'pw-f'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', p.m.title);
        f.innerHTML = `<div class="pw-dim"></div><div class="pw-card" style="width:${w}px;height:${w * RATIO}px" tabindex="0" role="button" aria-label="Çevir"><div class="pw-face"></div><div class="pw-face pw-back"><em>${esc(p.m.note || 'Buraya bir not yaz')}</em><small>${[p.m.title, day(p.m.date)].filter(Boolean).map(esc).join(', ')}</small></div></div>
            <nav class="pw-tools"><button onclick="O2.wallGo(-1)" aria-label="Önceki">${IC.prev}</button><button id="pw-fav" class="${p.m.fav ? 'on' : ''}" onclick="O2.wallFav()" aria-label="Kalp koy" aria-pressed="${!!p.m.fav}">${IC.heart}</button><button class="t" onclick="O2.wallEdit()">Düzenle</button><button onclick="O2.wallGo(1)" aria-label="Sonraki">${IC.next}</button></nav>`;
        if (!p.big) p.big = paint(p.m, p.img, Math.round(Math.min(1100, w * Math.min(3, devicePixelRatio || 1)))); f.querySelector('.pw-face').appendChild(p.big); const sheen = document.createElement('i'); f.querySelector('.pw-face').appendChild(sheen);
        const card = f.querySelector('.pw-card'), F = W.F = { id: p.id, p, el: f, card, a: 0, x: 0, from: `translate(${r.x - W.w / 2}px, ${r.y - (W.h / 2 - 34)}px) rotate(${r.r}deg) scale(${r.s / w})` };
        card.style.transform = F.from; W.root.appendChild(f); W.root.classList.add('front'); p.away = true; p.rope.p[p.n].w = 1; buzz(12); void card.offsetWidth; f.classList.add('on'); turn();
        // Parmakla yana çekince kart gerçekten döner; bırakınca en yakın yüze oturur
        let d = null; card.addEventListener('pointerdown', (e) => { d = { x: e.clientX, y: e.clientY, a: F.a, t: performance.now(), mv: 0 }; card.setPointerCapture(e.pointerId); });
        card.addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x; d.mv = Math.max(d.mv, Math.hypot(dx, e.clientY - d.y)); if (d.mv < 6) return; card.classList.add('hold'); F.a = d.a + dx * .62; F.x = clamp((d.y - e.clientY) * .08, -16, 16); turn(); });
        const end = (e) => { if (!d) return; const dx = e.clientX - d.x, fast = Math.abs(dx) > 30 && performance.now() - d.t < 260; card.classList.remove('hold'); F.a = d.mv < 6 ? (e.type === 'pointerup' ? d.a + 180 : d.a) : fast ? d.a + Math.sign(dx) * 180 : Math.round(F.a / 180) * 180; F.x = 0; d = null; buzz(10); turn(); };
        card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end); card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); F.a += 180; turn(); } });
        f.querySelector('.pw-dim').onclick = () => drop(); f.addEventListener('pointerdown', () => { clearTimeout(W && W.show); }, true);
    }
    function turn() { const F = W && W.F; if (!F) return; F.card.style.transform = `rotateX(${F.x}deg) rotateY(${F.a}deg)`; F.card.style.setProperty('--s', `${clamp(50 + Math.sin(F.a / 57.3) * 90 + F.x * 2, -40, 140)}%`); }
    function drop(now) {
        const F = W && W.F; if (!F) return; W.F = null; W.root.classList.remove('front'); clearTimeout(W.show); const p = F.p, r = rect(p), done = () => { p.away = false; p.rope.p[p.n].w = 1 / 5; if (!now) { p.vt += (Math.random() < .5 ? -1 : 1) * 1.9; p.vp += 1.6; } F.el.remove(); };
        if (now) return done();
        F.el.classList.remove('on'); F.card.style.transform = `translate(${r.x - W.w / 2}px, ${r.y - (W.h / 2 - 34)}px) rotate(${r.r}deg) scale(${r.s / F.card.offsetWidth}) rotateY(${Math.round(F.a / 360) * 360}deg)`; setTimeout(done, W.calm ? 0 : 420);
    }
    O2.wallOpen = (id) => { const p = W && W.S.photos.find(x => x.id === id); if (p) { W.scroll.scrollTop = p.rope.p[p.n].y - W.h * .3; W.S.scroll = W.scroll.scrollTop; take(p); } };
    O2.wallGo = (k) => { const F = W && W.F; if (!F) return; const l = W.S.photos, i = (l.indexOf(F.p) + k + l.length) % l.length; drop(true); O2.wallOpen(l[i].id); };
    O2.wallFav = () => { const F = W.F, on = !F.p.m.fav; F.p.m.fav = on; O2.usFav(F.id, on); const b = document.getElementById('pw-fav'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (!on) return; buzz([20, 40, 60]); if (W.calm) return; for (let i = 0; i < 9; i++) { const h = document.createElement('b'); h.className = 'pw-h'; h.style.cssText = `left:${50 + (Math.random() - .5) * 46}%;--d:${(Math.random() - .5) * 90}px;animation-delay:${i * .09}s;scale:${.6 + Math.random()}`; F.el.appendChild(h); setTimeout(() => h.remove(), 2900); } };
    O2.wallEdit = () => { const id = W.F.id; O2.usMemory(id); };
    // Anıları sırayla oynat: önce fotoğraf, sonra arkasındaki not
    O2.wallPlay = () => {
        const l = W.S.photos; if (!l.length) return; let i = 0;
        const next = () => { if (!W) return; if (W.F) { if (i >= l.length) { drop(); return; } drop(true); } O2.wallOpen(l[i].id); i++; W.show = setTimeout(() => { if (!W || !W.F) return; W.F.a += 180; turn(); W.show = setTimeout(next, 5200); }, 3600); };
        next();
    };
    const baseBack = O2.back;
    O2.back = () => { if (!W || document.querySelector('#o2-us .us-sheet')) return baseBack(); if (W.F) return drop(); shut(); };
    O2.wallState = () => W && { photos: W.S.photos, room: W.room, F: W.F, S: W.S };
})();
