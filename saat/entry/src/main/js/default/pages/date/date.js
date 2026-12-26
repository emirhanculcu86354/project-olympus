import router from '@system.router';
import { load, save, dayKey, pad } from '../../common/store.js';

var FIRST = 2026;

function days() {
    var a = [], i;
    for (i = 1; i <= 31; i++) a.push('' + i);
    return a;
}

export default {
    data: {
        days: days(),
        months: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
        years: ['2026', '2027', '2028', '2029', '2030'],
        d: 0, m: 0, y: 0
    },
    onInit() {
        var self = this;
        load('exam', dayKey(), function (v) {
            self.y = Math.max(0, Math.min(4, parseInt(v.substr(0, 4), 10) - FIRST));
            self.m = parseInt(v.substr(4, 2), 10) - 1;
            self.d = parseInt(v.substr(6, 2), 10) - 1;
        });
    },
    setDay(e) { this.d = parseInt(e.newSelected, 10); },
    setMonth(e) { this.m = parseInt(e.newSelected, 10); },
    setYear(e) { this.y = parseInt(e.newSelected, 10); },
    done() {
        // 31 Şubat gibi bir seçim, ayın son gününe çekilir
        var last = new Date(Date.UTC(FIRST + this.y, this.m + 1, 0)).getUTCDate();
        save('exam', '' + (FIRST + this.y) + pad(this.m + 1) + pad(Math.min(last, this.d + 1)));
        this.home();
    },
    onSwipe(e) { if (e.direction === 'right') this.home(); },
    home() { router.replace({ uri: 'pages/home/home' }); }
};
