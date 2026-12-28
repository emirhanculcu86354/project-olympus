// Olympus — kardiyo ölçeri: kayıt satırlarından mesafe, süre, tırmanış ve bölümler. Swift karşılığı: ios/App/App/TrackMeter.swift
// İkisi satır satır aynı hesabı yapar (scripts/takip-deneme.*); birini değiştiren diğerini de değiştirir. Satır biçimi Swift dosyasında yazılı.
(function (root) {
    const O2 = root.O2 = root.O2 || {};
    const RAD = Math.PI / 180;
    const distance = (a, b) => { const x = (b[3] - a[3]) * RAD * Math.cos((a[2] + b[2]) / 2 * RAD), y = (b[2] - a[2]) * RAD; return Math.sqrt(x * x + y * y) * 6371000; };
    const fine = (x) => x[7] >= 0 && x[8] >= 0 && x[8] <= 1.5;

    class TrackMeter {
        constructor(start, maxSpeed) {
            Object.assign(this, { start, maxSpeed, meters: 0, moving: 0, climb: 0, descent: 0, speed: 0, steps: 0, splits: [], paused: false, pausedTotal: 0, pausedAt: 0, lastTime: start, lat: 0, lon: 0, variance: -1, hasFix: false, last: null, anchor: null, height: null, walked: -1, walkedAt: 0, byStep: false });
        }
        clock(t) { return Math.max(0, (this.paused ? Math.min(t, this.pausedAt) : t) - this.start - this.pausedTotal); }
        add(r) {
            if (r.length < 2 || r[0] < this.lastTime - 1) return;
            const t = r[0];
            this.lastTime = Math.max(this.lastTime, t);
            if (r[1] === 1) { if (!this.paused) { this.paused = true; this.pausedAt = t; this.speed = 0; } }
            else if (r[1] === 2) { if (this.paused) { this.paused = false; this.pausedTotal += Math.max(0, t - this.pausedAt); this.last = this.anchor = null; this.variance = -1; this.walked = -1; } }
            else if (r[1] === 3) { if (r.length >= 6) this.walk(r); }
            else if (r[1] === 0 && r.length >= 12) this.locate(r);
        }
        advance(step, from, to) {
            if (!(step > 0)) return;
            const before = this.meters;
            this.meters += step;
            this.moving += to - from;
            while ((this.splits.length + 1) * 1000 <= this.meters) this.splits.push(this.clock(from + ((this.splits.length + 1) * 1000 - before) / step * (to - from)));
        }
        walk(r) {
            this.steps = Math.max(this.steps, r[2]);
            const walked = this.walked, walkedAt = this.walkedAt;
            this.walked = r[3];
            this.walkedAt = r[0];
            if (this.paused || walked < 0 || !(r[3] > walked)) return;
            const since = this.last ? r[0] - this.last[0] : r[0] - this.start - this.pausedTotal;
            if (!(since > 10)) return;
            const step = r[3] - walked, from = Math.max(this.last ? this.last[0] : this.start, walkedAt);
            this.advance(step, from, r[0]);
            this.speed = Math.min(this.maxSpeed, step / Math.max(1, r[0] - from));
            this.byStep = true;
        }
        locate(r) {
            if (this.paused || r[4] < 0 || r[4] > 50) return;
            this.smooth(r);
            this.rise(r);
            // Hızı ölçülemeyen noktada titreme çok olduğundan yumuşatılmış yer kullanılır
            const a = this.last, here = r.slice();
            here[2] = this.lat; here[3] = this.lon;
            if (!a || this.byStep) { this.last = r; this.anchor = here; this.byStep = false; return; }
            const dt = r[0] - a[0];
            if (!(dt > 0)) return;
            this.last = r;
            const from = this.anchor || a, whole = r[0] - from[0], d = distance(from, here);
            if (dt > 30) { if (d / dt <= this.maxSpeed) this.advance(d, a[0], r[0]); this.anchor = here; return; }
            if (fine(r)) {
                const v0 = fine(a) ? a[7] : r[7];
                this.anchor = here;
                if (r[7] > this.maxSpeed) return;
                const still = r[7] < 0.35 && v0 < 0.35;
                this.speed = this.speed * 0.7 + (still ? 0 : r[7]) * 0.3;
                if (!still) this.advance((v0 + r[7]) / 2 * dt, a[0], r[0]);
            } else if (d >= Math.max(8, Math.min(r[4], 30))) {
                this.anchor = here;
                if (d / whole > this.maxSpeed) return;
                this.speed = this.speed === 0 ? d / whole : this.speed * 0.6 + d / whole * 0.4;
                this.advance(d, from[0], r[0]);
            } else if (whole > 12) this.speed = 0;
        }
        smooth(r) {
            const acc = Math.max(3, r[4]), prev = this.last ? this.last[0] : r[0];
            if (this.variance < 0 || r[0] - prev > 30) { this.lat = r[2]; this.lon = r[3]; this.variance = acc * acc; this.hasFix = true; return; }
            this.variance += Math.max(0, r[0] - prev) * 9;
            const k = this.variance / (this.variance + acc * acc);
            this.lat += k * (r[2] - this.lat);
            this.lon += k * (r[3] - this.lon);
            this.variance *= 1 - k;
        }
        rise(r) {
            const baro = r[9] > -9000;
            if (!baro && !(r[6] >= 0 && r[6] <= 15)) return;
            const h = baro ? r[9] : r[5], need = baro ? 1.5 : 6;
            if (this.height === null) { this.height = h; return; }
            if (h - this.height >= need) { this.climb += h - this.height; this.height = h; } else if (this.height - h >= need) { this.descent += this.height - h; this.height = h; }
        }
    }

    const spoken = (sec) => { const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60; return [h ? `${h} saat` : '', m ? `${m} dakika` : '', r || !s ? `${r} saniye` : ''].filter(Boolean).join(' '); };
    // goal: null | { type: 'distance', value: m } | { type: 'time', value: sn } | { type: 'interval', work, rest, reps }
    class TrackCoach {
        constructor(goal, ghost) { Object.assign(this, { goal: goal || null, ghost: ghost || [], km: 0, half: false, done: false, phase: -1 }); }
        lead(m, clock) {
            if (!this.ghost.length || !(m > 0)) return null;
            const i = m / 100, n = Math.floor(i);
            if (n >= this.ghost.length) return null;
            const a = n ? this.ghost[n - 1] : 0;
            return a + (this.ghost[n] - a) * (i - n) - clock;
        }
        progress(m, clock) { const g = this.goal; return !g ? -1 : Math.min(1, g.type === 'distance' ? m / g.value : g.type === 'time' ? clock / g.value : clock / ((g.work + g.rest) * g.reps)); }
        // Aralık antrenmanında şu anki bölüm
        stage(clock) { const g = this.goal, all = g.work + g.rest, round = Math.floor(clock / all), into = clock - round * all, hard = into < g.work; return { round, hard, over: round >= g.reps, left: Math.ceil(hard ? g.work - into : all - into) }; }
        cues(m, clock, splits) {
            const out = [], g = this.goal;
            if (splits.length > this.km) {
                const n = this.km = splits.length, l = this.lead(m, clock);
                out.push(`${n} kilometre. Son kilometre ${spoken(splits[n - 1] - (n > 1 ? splits[n - 2] : 0))}. Toplam ${spoken(splits[n - 1])}${l !== null && Math.abs(l) >= 1 ? `. Hayaletin ${spoken(Math.abs(l))} ${l > 0 ? 'önündesin' : 'gerisindesin'}` : ''}`);
            }
            if (g && g.type !== 'interval') {
                const p = this.progress(m, clock);
                if (p >= 1 && !this.done) { this.done = this.half = true; out.push('Hedef tamam. Harika iş'); } else if (p >= 0.5 && !this.half) { this.half = true; out.push('Hedefin yarısı tamam'); }
            } else if (g) {
                const s = this.stage(clock), now = s.over ? Infinity : s.round * 2 + (s.hard ? 0 : 1);
                if (now !== this.phase && !this.done) { this.phase = now; if (s.over) { this.done = true; out.push('Aralıklar tamam. Soğumaya geç'); } else out.push(s.hard ? `Hızlan. ${s.round + 1}. tekrar` : 'Yavaşla. Toparlan'); }
            }
            return out;
        }
    }
    O2.TrackMeter = TrackMeter;
    O2.TrackCoach = TrackCoach;
})(typeof window === 'undefined' ? globalThis : window);
