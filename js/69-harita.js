// Olympus — 3B harita: karanlık şehir, yüksekliğe göre binalar, ısı renkli iz. Kütüphane yalnız harita açılınca iner.
// Harita verisi: OpenFreeMap (© OpenMapTiles, OpenStreetMap), arazi: AWS Terrain Tiles. İkisi de anahtarsız.
(function () {
    const O2 = window.O2 = window.O2 || {};
    const meta = (n) => (document.querySelector(`meta[name="${n}"]`) || {}).content;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let lib = null;
    const load = () => lib = lib || new Promise((ok, no) => {
        if (window.maplibregl) return ok(window.maplibregl);
        const css = document.createElement('link'), js = document.createElement('script');
        css.rel = 'stylesheet'; css.href = meta('harita-css'); js.src = meta('harita-js');
        js.onload = () => ok(window.maplibregl); js.onerror = () => { lib = null; no(new Error('Harita kütüphanesi inmedi')); };
        document.head.append(css, js);
    });

    // Isı ölçeği: 0 yavaş (soğuk) → 1 hızlı (akkor)
    const HEAT = [[0, [84, 92, 255]], [.28, [176, 72, 214]], [.52, [255, 84, 52]], [.78, [255, 184, 77]], [1, [255, 244, 210]]];
    O2.heat = (x, a = 1) => { x = Math.max(0, Math.min(1, x)); let i = 1; while (i < HEAT.length - 1 && x > HEAT[i][0]) i++; const [p, c] = HEAT[i - 1], [q, d] = HEAT[i], k = (x - p) / (q - p); return `rgba(${c.map((v, j) => Math.round(v + (d[j] - v) * k)).join(',')},${a})`; };
    // Hızı kişinin kendi ortalamasına göre yerleştirir: ortalama hız ölçeğin ortasında
    O2.heatOf = (v, avg) => avg > 0 ? (v / avg - .7) / .6 : .5;

    // Haritanın mevsim tonları; temasız hâli ''
    const TONES = {
        '': { zemin: '#070a11', yesil: '#0b1a17', park: '#0c1f1a', su: '#0a1c36', sokak: '#1c2740', cadde: '#2a3a5e', ana: '#33497a', bina: ['#121a2b', '#1c2843', '#34476f', '#5b76ac'], ufuk: '#4a2214', sis: '#070a12' },
        kis: { zemin: '#0b1520', yesil: '#1a2c3a', park: '#21374a', su: '#0b2a47', sokak: '#29405a', cadde: '#3c5f82', ana: '#5a8bb5', bina: ['#223648', '#36536d', '#6b93b5', '#c4e2f7'], ufuk: '#2c5878', sis: '#0f2030' },
        ilkbahar: { zemin: '#08110d', yesil: '#143122', park: '#1c4a2f', su: '#0c2b38', sokak: '#22372e', cadde: '#345a45', ana: '#4a7d5c', bina: ['#1d2a27', '#33413d', '#6d5f6e', '#d59ab4'], ufuk: '#5a2c42', sis: '#0a1610' },
        yaz: { zemin: '#120b0e', yesil: '#1f2415', park: '#2b3319', su: '#0e2b40', sokak: '#3a2529', cadde: '#5a3530', ana: '#8a4c38', bina: ['#291a20', '#412830', '#7a4540', '#e08d5e'], ufuk: '#7a3218', sis: '#1a0e10' },
        sonbahar: { zemin: '#100b08', yesil: '#2c1e0e', park: '#42290f', su: '#142634', sokak: '#33261c', cadde: '#533a26', ana: '#7c5230', bina: ['#241a14', '#3b2a1e', '#6c4a2e', '#c08345'], ufuk: '#5e2f12', sis: '#17100a' }
    };
    const tone = () => TONES[(!document.body.classList.contains('dilala-mode') && O2.activeSeason && O2.activeSeason()) || ''];
    const width = (a, b) => ['interpolate', ['exponential', 1.6], ['zoom'], 11, a, 18, b];
    const road = (id, cls, color, a, b, extra = {}) => ({ id, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: extra.min || 5, filter: ['in', ['get', 'class'], ['literal', cls]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width(a, b), ...(extra.paint || {}) } });
    const FONT = ['Noto Sans Regular'], NAME = ['coalesce', ['get', 'name:tr'], ['get', 'name']];
    const label = (id, layer, minzoom, size, color, extra = {}) => ({ id, type: 'symbol', source: 'omt', 'source-layer': layer, minzoom, ...(extra.filter ? { filter: extra.filter } : {}), layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': size, 'text-max-width': 8, ...(extra.layout || {}) }, paint: { 'text-color': color, 'text-halo-color': '#05070c', 'text-halo-width': 1.4 } });
    const style = (t = tone()) => ({
        version: 8,
        glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
        projection: { type: 'globe' },
        sky: { 'sky-color': '#03050a', 'horizon-color': t.ufuk, 'fog-color': t.sis, 'fog-ground-blend': .6, 'horizon-fog-blend': .7, 'sky-horizon-blend': .8, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, .9, 8, .5, 12, 0] },
        light: { anchor: 'viewport', color: '#ffd9b0', intensity: .35, position: [1.3, 210, 30] },
        sources: {
            omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
            dem: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 13, encoding: 'terrarium' },
            iz: { type: 'geojson', lineMetrics: true, data: { type: 'FeatureCollection', features: [] } }
        },
        layers: [
            { id: 'zemin', type: 'background', paint: { 'background-color': t.zemin } },
            { id: 'golge', type: 'hillshade', source: 'dem', maxzoom: 16, paint: { 'hillshade-exaggeration': .4, 'hillshade-shadow-color': '#010204', 'hillshade-highlight-color': '#1b2437', 'hillshade-accent-color': '#0b101b' } },
            { id: 'yesil', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass']]], paint: { 'fill-color': t.yesil, 'fill-opacity': .7 } },
            { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': t.park, 'fill-opacity': .6 } },
            { id: 'saha', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['pitch', 'track', 'stadium']]], paint: { 'fill-color': '#173327', 'fill-outline-color': '#2d6a50' } },
            { id: 'su', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': t.su } },
            { id: 'dere', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': '#12305a', 'line-width': width(.5, 5) } },
            road('patika', ['path', 'track'], '#42557c', .4, 3, { min: 13, paint: { 'line-dasharray': [1.5, 1.6] } }),
            road('sokak', ['minor', 'service'], t.sokak, .4, 13, { min: 12 }),
            road('cadde', ['tertiary', 'secondary'], t.cadde, .9, 19),
            road('ana', ['primary', 'trunk', 'motorway'], t.ana, 1.1, 17),
            { id: 'ray', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12, filter: ['in', ['get', 'class'], ['literal', ['rail', 'transit']]], paint: { 'line-color': '#3b4664', 'line-width': 1, 'line-dasharray': [4, 3] } },
            { id: 'bina', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 13.5, filter: ['!=', ['get', 'hide_3d'], true], paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, t.bina[0], 20, t.bina[1], 60, t.bina[2], 160, t.bina[3]], 'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 15, ['coalesce', ['get', 'render_height'], 6]], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': .78 } },
            // Dar sokakta GPS kayması izi binanın altına sokmasın diye binalardan sonra
            { id: 'iz-hale', type: 'line', source: 'iz', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ff6a3c', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 10, 17, 30], 'line-blur': ['interpolate', ['linear'], ['zoom'], 11, 9, 17, 26], 'line-opacity': .5 } },
            { id: 'iz', type: 'line', source: 'iz', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 17, 8], 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#ff5434', 1, '#ffb84d'] } },
            label('yol-adi', 'transportation_name', 14, ['interpolate', ['linear'], ['zoom'], 14, 10, 18, 14], '#8d9ab6', { layout: { 'symbol-placement': 'line' } }),
            label('su-adi', 'water_name', 9, 12, '#5f86c4'),
            label('park-adi', 'park', 13, 11, '#6fae94'),
            label('yer', 'place', 3, ['interpolate', ['linear'], ['zoom'], 4, 11, 14, 16], '#d5dcea', { filter: ['in', ['get', 'class'], ['literal', ['country', 'city', 'town', 'suburb', 'village', 'neighbourhood', 'quarter']]] })
        ]
    });

    const bearing = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r), y = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r); return Math.atan2(x, y) / r; };
    O2.bearing = bearing;
    const turn = (from, to, k) => from + ((((to - from) % 360) + 540) % 360 - 180) * k;

    // İnternet ya da WebGL yoksa: aynı arayüz, ızgara üstünde yalnız iz
    function flat(el) {
        const c = document.createElement('canvas');
        c.className = 'rn-flat';
        el.appendChild(c);
        let pts = [], avg = 0, pad = 0, me = null;
        const draw = () => {
            const w = el.clientWidth, h = el.clientHeight, d = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d');
            if (!w || !h) return;
            c.width = w * d; c.height = h * d; g.scale(d, d);
            g.strokeStyle = 'rgba(120,150,210,.09)'; g.lineWidth = 1;
            for (let x = w / 2 % 38; x < w; x += 38) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
            for (let y = 0; y < h; y += 38) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
            const all = pts.length ? pts : me ? [me] : [];
            if (!all.length) return;
            const k = Math.cos(all[0][0] * Math.PI / 180), xs = all.map(p => p[1] * k), ys = all.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), H = h - pad - 150, s = Math.min((w - 70) / Math.max(x1 - x0, .0006), H / Math.max(y1 - y0, .0006));
            const at = (p) => [w / 2 + (p[1] * k - (x0 + x1) / 2) * s, 110 + H / 2 - (p[0] - (y0 + y1) / 2) * s];
            g.lineCap = g.lineJoin = 'round';
            for (const [lw, a] of [[16, .16], [5, 1]]) for (let i = 1; i < pts.length; i++) { g.strokeStyle = O2.heat(O2.heatOf(pts[i][2] || avg, avg), a); g.lineWidth = lw; g.beginPath(); g.moveTo(...at(pts[i - 1])); g.lineTo(...at(pts[i])); g.stroke(); }
            const e = at(all[all.length - 1]); g.fillStyle = '#fff'; g.beginPath(); g.arc(e[0], e[1], 7, 0, 7); g.fill();
        };
        const ro = new ResizeObserver(draw); ro.observe(el);
        return { flat: true, setTrail(p, a) { pts = p; avg = a; draw(); }, setMe(p) { me = p; draw(); }, follow() { }, land() { draw(); }, fit() { draw(); }, setPad(p) { pad = p; draw(); }, fly: async () => { }, stopFly() { }, resize: draw, canvas: () => c, idle: async () => draw(), destroy() { ro.disconnect(); c.remove(); } };
    }

    // el: kapsayıcı. Döndürdüğü nesne düz haritayla aynı işlevleri taşır
    O2.map3d = async (el, { center = null, zoom = 15.5, pitch = 55, globe = false, touch = true, onMove = null } = {}) => {
        let gl;
        try { gl = await load(); if (!el.isConnected) return null; } catch (e) { return flat(el); }
        let map;
        try {
            map = new gl.Map({
                container: el, style: style(), center: center ? [center[1], center[0]] : [32.85, 39.2], zoom: globe ? 2.1 : center ? zoom : 4.6, pitch: globe ? 0 : pitch, maxPitch: 75, interactive: touch, fadeDuration: 0, maxTileCacheSize: 60,
                pixelRatio: Math.min(2, devicePixelRatio || 1), attributionControl: false, canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true }
            });
        } catch (e) { console.warn('3B harita açılamadı:', e.message); el.innerHTML = ''; return flat(el); }
        map.addControl(new gl.AttributionControl({ compact: true, customAttribution: 'Arazi: Mapzen, AWS' }), 'top-left');
        map.on('error', () => { }); // tek tek karo hataları kaydı bozmasın
        const ready = new Promise(ok => map.once('load', ok));
        const dot = document.createElement('div');
        dot.className = 'rn-me'; dot.innerHTML = '<i></i><b></b>';
        const me = new gl.Marker({ element: dot, rotationAlignment: 'map', pitchAlignment: 'map' });
        const wide = () => el.clientWidth >= 900, room = (top, b, side = 0) => wide() ? { top, bottom: 40, left: side, right: 430 + side } : { top, bottom: b, left: side, right: side };
        let pad = 0, shown = false, head = 0, flight = 0, dead = false, latest = null, busy = false;
        if (onMove) ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart'].forEach(n => map.on(n, (e) => { if (e.originalEvent) onMove(); }));
        const trail = (pts, avg) => {
            const src = map.getSource('iz');
            if (!src) return;
            const line = pts.map(p => [p[1], p[0]]);
            src.setData(line.length > 1 ? { type: 'Feature', geometry: { type: 'LineString', coordinates: line }, properties: {} } : { type: 'FeatureCollection', features: [] });
            if (line.length < 2) return;
            // Renkler çizgi boyunca en çok 60 durakta, yol uzunluğuna göre yerleşir
            const len = [0], k = Math.cos(pts[0][0] * Math.PI / 180);
            for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot((pts[i][1] - pts[i - 1][1]) * k, pts[i][0] - pts[i - 1][0]));
            const total = len[len.length - 1];
            if (!total) return;
            const step = Math.max(1, Math.ceil(pts.length / 60)), stops = [];
            let before = -1;
            for (let i = 0; i < pts.length; i += step) { const at = len[i] / total; if (at <= before + 1e-6 || at > 1) continue; const seg = pts.slice(i, i + step), v = seg.reduce((a, p) => a + (p[2] || avg), 0) / seg.length; stops.push(at, O2.heat(O2.heatOf(v, avg))); before = at; }
            if (stops.length < 4) stops.push(1, stops[1] || '#ffb84d');
            map.setPaintProperty('iz', 'line-gradient', ['interpolate', ['linear'], ['line-progress'], ...stops]);
        };
        const api = {
            map,
            // Üst üste gelen güncellemelerden yalnız sonuncusu çizilir
            setTrail(pts, avg) { latest = [pts, avg]; if (busy) return; busy = true; ready.then(() => { busy = false; if (!dead && latest) trail(...latest); }); },
            setMe(p, heading) { if (dead) return; me.setLngLat([p[1], p[0]]); if (!shown) { me.addTo(map); shown = true; } if (heading !== null && heading !== undefined) { head = turn(head, heading, .5); me.setRotation(head); dot.classList.add('dir'); } },
            setPad(p) { pad = p; },
            follow(p, { heading = null, mode = '3b', ms = 1000 } = {}) {
                if (dead) return;
                const up = mode === 'ust';
                map.easeTo({ center: [p[1], p[0]], zoom: up ? 15.6 : 16.6, pitch: up ? 0 : 60, bearing: up ? 0 : heading === null ? map.getBearing() : turn(map.getBearing(), heading, .6), padding: room(70, pad), duration: calm.matches ? 0 : ms, easing: (t) => t });
            },
            fit(pts, { pitch: tilt = 45, ms = 900, top = 90 } = {}) {
                if (dead || !pts.length) return;
                const b = new gl.LngLatBounds();
                pts.forEach(p => b.extend([p[1], p[0]]));
                map.fitBounds(b, { padding: room(top, pad + 40, 44), pitch: tilt, maxZoom: 16.5, duration: calm.matches ? 0 : ms });
            },
            // Uzaydan sokağına iniş
            land(p) { if (dead) return; if (calm.matches) map.jumpTo({ center: [p[1], p[0]], zoom: 15.4, pitch: 50 }); else map.flyTo({ center: [p[1], p[0]], zoom: 15.4, pitch: 52, bearing: -18, padding: room(60, pad), duration: 3600, curve: 1.5, essential: true }); },
            // Rotanın üstünden uçuş; tick(0–1) ile göstergeler ilerler
            async fly(pts, avg, { ms = 16000, tick = () => { } } = {}) {
                await ready;
                const id = ++flight, n = pts.length - 1, at = (x) => { const i = Math.min(n - 1, Math.floor(x)), k = x - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; };
                if (n < 2) return;
                const far = Math.max(3, Math.round(n * .05));
                let b = bearing(pts[0], at(Math.min(n, far))), drawn = -1, eye = pts[0];
                map.stop();
                map.easeTo({ center: [pts[0][1], pts[0][0]], zoom: 15.7, pitch: 64, bearing: b, padding: room(0, pad * .6), duration: 1500 });
                trail([], avg);
                await new Promise(ok => setTimeout(ok, 1550));
                await new Promise(done => {
                    const t0 = performance.now();
                    const frame = (now) => {
                        if (dead || id !== flight) return done();
                        const x = Math.max(0, Math.min(1, (now - t0) / ms)), i = x * n, p = at(Math.min(n - .001, i));
                        b = turn(b, bearing(p, at(Math.min(n - .001, i + far))), .035);
                        eye = [eye[0] + (p[0] - eye[0]) * .12, eye[1] + (p[1] - eye[1]) * .12];
                        map.jumpTo({ center: [eye[1], eye[0]], bearing: b });
                        api.setMe(p);
                        if (Math.floor(i) !== drawn) { drawn = Math.floor(i); trail([...pts.slice(0, drawn + 1), [...p, pts[drawn][2]]], avg); }
                        tick(x);
                        if (x < 1) requestAnimationFrame(frame); else done();
                    };
                    requestAnimationFrame(frame);
                });
                if (id === flight && !dead) { trail(pts, avg); api.fit(pts, { ms: 1800 }); }
            },
            stopFly() { flight++; },
            idle: (ms = 6000) => Promise.race([new Promise(ok => map.once('idle', ok)), new Promise(ok => setTimeout(ok, ms))]),
            canvas: () => map.getCanvas(),
            resize() { if (!dead) map.resize(); },
            destroy() { if (dead) return; dead = true; flight++; map.remove(); }
        };
        ready.then(() => { el.classList.add('acik'); const a = el.querySelector('.maplibregl-ctrl-attrib'); if (a) { a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); } });
        return api;
    };
})();
