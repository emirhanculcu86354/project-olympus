import router from '@system.router';
import vibrator from '@system.vibrator';
import brightness from '@system.brightness';
import { PLAN } from '../../common/plan.js';
import { load, save, pad, parseDay } from '../../common/store.js';

var REST = 90;

export default {
    data: {
        phase: 0, day: 0, mode: 'set', counter: '', exName: '', target: '', setText: '', doneText: 'Set tamam', pct: 0,
        restTitle: 'Dinlen', clock: '0:00', nextText: '', restPct: 100, skipText: 'Atla', total: 0, minutes: 0
    },
    ex: [], done: [], at: 0, began: 0, until: 0, span: REST, hold: false, timer: null, before: 'set', logged: false,

    onInit() {
        var self = this;
        this.keepOn(true);
        load('rest', '90', function (r) { self.span = parseInt(r, 10) || REST; });
        // cur: yarım kalan antrenman "faz.gün.başlangıç(dk, 36'lık).set sayıları"
        load('cur', '', function (v) {
            var p = v ? v.split('.') : null, i;
            if (p) { self.phase = parseInt(p[0], 10); self.day = parseInt(p[1], 10); }
            self.ex = parseDay(PLAN[self.phase][self.day]).ex;
            self.began = p ? parseInt(p[2], 36) : Math.floor(Date.now() / 60000);
            self.done = [];
            for (i = 0; i < self.ex.length; i++) self.done.push(p && p[3] ? parseInt(p[3].charAt(i), 36) || 0 : 0);
            self.at = 0;
            while (self.at < self.ex.length - 1 && self.done[self.at] >= self.ex[self.at].s) self.at++;
            self.paint();
        });
    },
    onDestroy() { this.stop(); this.keepOn(false); },
    keepOn(on) { brightness.setKeepScreenOn({ keepScreenOn: on }); },
    counts() { var s = '', i; for (i = 0; i < this.done.length; i++) s += Math.min(35, this.done[i]).toString(36); return s; },
    isTimed() { return /sn|dk/.test(this.ex[this.at].t); },
    paint() {
        var e = this.ex[this.at], i, all = 0, sum = 0;
        for (i = 0; i < this.ex.length; i++) { all += this.ex[i].s; sum += this.done[i]; }
        this.total = sum;
        this.pct = Math.min(100, Math.round(sum * 100 / all));
        this.counter = (this.at + 1) + ' / ' + this.ex.length;
        this.exName = e.n;
        this.target = e.t;
        this.setText = 'Set ' + Math.min(e.s, this.done[this.at] + 1) + ' / ' + e.s;
        this.doneText = this.isTimed() ? 'Süreyi başlat' : 'Set tamam';
    },
    tapDone() {
        var m;
        if (this.isTimed()) {
            m = this.ex[this.at].t.match(/(\d+)\s*(sn|dk)/);
            this.run(parseInt(m[1], 10) * (m[2] === 'dk' ? 60 : 1), true);
        } else this.completeSet();
    },
    completeSet() {
        this.done[this.at]++;
        save('cur', this.phase + '.' + this.day + '.' + this.began.toString(36) + '.' + this.counts());
        if (this.done[this.at] >= this.ex[this.at].s && !this.advance()) { this.finish(); return; }
        this.paint();
        vibrator.vibrate({ mode: 'short' });
        this.run(this.span, false);
    },
    // Sıradaki bitmemiş harekete geç; kalmadıysa false
    advance() {
        var i, n = this.ex.length, k;
        for (i = 1; i <= n; i++) {
            k = (this.at + i) % n;
            if (this.done[k] < this.ex[k].s) { this.at = k; return true; }
        }
        return false;
    },
    skipEx() { if (this.ex.length > 1) { this.at = (this.at + 1) % this.ex.length; this.paint(); } },
    run(sec, hold) {
        var self = this;
        this.stop();
        this.hold = hold;
        this.len = sec;
        this.until = Date.now() + sec * 1000;
        this.restTitle = hold ? this.ex[this.at].n : 'Dinlen';
        this.nextText = hold ? 'Dayan!' : 'Sıradaki: ' + this.ex[this.at].n;
        this.skipText = hold ? 'Bitti' : 'Atla';
        this.mode = 'rest';
        this.tick();
        this.timer = setInterval(function () { self.tick(); }, 500);
    },
    tick() {
        var left = Math.max(0, Math.ceil((this.until - Date.now()) / 1000));
        this.clock = Math.floor(left / 60) + ':' + pad(left % 60);
        this.restPct = Math.min(100, Math.round(left * 100 / this.len));
        if (left <= 0) { vibrator.vibrate({ mode: 'long' }); this.endRest(); }
    },
    addRest(n) {
        this.until = Math.max(Date.now() + 1000, this.until + n * 1000);
        this.len = Math.max(15, this.len + n);
        // Dinlenme süresi bir sonraki sete de uygulanır
        if (!this.hold) { this.span = Math.min(600, this.len); save('rest', this.span); }
        this.tick();
    },
    endRest() {
        var held = this.hold;
        this.stop();
        this.hold = false;
        if (this.mode !== 'ask') this.mode = 'set';
        if (held) this.completeSet();
    },
    stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },
    onSwipe(e) {
        if (e.direction !== 'right') return;
        if (this.mode === 'end') { this.goHome(); return; }
        if (this.mode === 'ask') { this.back(); return; }
        if (!this.total) { this.leave(); return; }
        this.before = this.mode;
        this.mode = 'ask';
    },
    back() { this.mode = this.timer ? this.before : 'set'; },
    leave() { router.replace({ uri: 'pages/home/home' }); },
    finish() {
        var self = this, row;
        if (this.logged) return;
        this.logged = true;
        this.stop();
        this.paint();
        this.minutes = Math.max(1, Math.floor(Date.now() / 60000) - this.began);
        row = '' + (this.phase + 1) + (this.day + 1) + '.' + this.began.toString(36) + '.' + this.minutes + '.' + this.counts();
        // Aktarılmamış en fazla 4 seans saklanır
        load('log', '', function (v) { save('log', (v ? v.split('_') : []).concat([row]).slice(-4).join('_')); });
        save('cur', '');
        this.mode = 'end';
        vibrator.vibrate({ mode: 'long' });
    },
    openSync() { router.replace({ uri: 'pages/sync/sync' }); },
    goHome() { router.replace({ uri: 'pages/home/home' }); }
};
