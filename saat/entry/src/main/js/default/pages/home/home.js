import router from '@system.router';
import app from '@system.app';
import vibrator from '@system.vibrator';
import { PLAN } from '../../common/plan.js';
import { load, save, dayKey, dayNo, parseDay } from '../../common/store.js';

export default {
    data: {
        phase: 0, day: 0, phaseText: '', name: '', info: '', canStart: false, startText: 'Başla', syncText: 'Telefona aktar',
        ml: 0, waterText: '0 L', waterPct: 0, examText: '--', examSub: 'Tarih ekle'
    },
    cur: '',
    onShow() {
        var self = this, today = dayKey();
        load('cur', '', function (v) { self.cur = v; self.paint(); });
        // pos: "faz.gün.tarih" — gün, tarihe göre her gün kendiliğinden ilerler
        load('pos', '0.0.' + today, function (v) {
            var p = v.split('.'), gone = Math.max(0, dayNo(today) - dayNo(p[2]));
            self.phase = parseInt(p[0], 10);
            self.day = (parseInt(p[1], 10) + gone) % PLAN[self.phase].length;
            self.paint();
        });
        load('wat', today + '.0', function (v) {
            var p = v.split('.');
            self.setWater(p[0] === today ? parseInt(p[1], 10) : 0);
        });
        load('exam', '', function (v) {
            if (!v) { self.examText = '--'; self.examSub = 'Tarih ekle'; return; }
            var left = dayNo(v) - dayNo(today);
            self.examText = left > 0 ? left + ' gün' : left === 0 ? 'Bugün!' : 'Geçti';
            self.examSub = v.substr(6, 2) + '.' + v.substr(4, 2) + '.' + v.substr(0, 4);
        });
        load('log', '', function (v) { self.syncText = v ? 'Aktar (' + v.split('_').length + ' seans)' : 'Telefona aktar'; });
    },
    paint() {
        var d = parseDay(PLAN[this.phase][this.day]), i, sets = 0;
        for (i = 0; i < d.ex.length; i++) sets += d.ex[i].s;
        this.phaseText = 'Faz ' + (this.phase + 1) + ' · Gün ' + (this.day + 1);
        this.name = d.name;
        this.info = d.ex.length ? d.ex.length + ' hareket · ' + sets + ' set' : 'Dinlenme günü';
        this.startText = this.cur ? 'Devam et' : 'Başla';
        this.canStart = d.ex.length > 0 || !!this.cur;
    },
    keep() { save('pos', this.phase + '.' + this.day + '.' + dayKey()); this.paint(); },
    moveDay(n) { var len = PLAN[this.phase].length; this.day = (this.day + n + len) % len; this.keep(); },
    nextPhase() { this.phase = (this.phase + 1) % PLAN.length; this.day = this.day % PLAN[this.phase].length; this.keep(); },
    start() { router.replace({ uri: 'pages/work/work', params: { phase: this.phase, day: this.day } }); },
    setWater(ml) {
        this.ml = ml;
        this.waterText = (ml / 1000).toFixed(2).replace('.', ',') + ' L';
        this.waterPct = Math.min(100, Math.round(ml / 30));
    },
    water(n) {
        this.setWater(Math.max(0, this.ml + n));
        save('wat', dayKey() + '.' + this.ml);
        vibrator.vibrate({ mode: 'short' });
    },
    openSync() { router.replace({ uri: 'pages/sync/sync' }); },
    openDate() { router.replace({ uri: 'pages/date/date' }); },
    onSwipe(e) { if (e.direction === 'right') app.terminate(); }
};
