import router from '@system.router';
import { load, save, dayKey, pad } from '../../common/store.js';

export default {
    data: { sel: '2027-1-1' },
    key: '',
    onInit() {
        var self = this;
        this.key = dayKey();
        this.sel = this.show(this.key);
        load('exam', this.key, function (v) { self.key = v; self.sel = self.show(v); });
    },
    show(k) { return k.substr(0, 4) + '-' + parseInt(k.substr(4, 2), 10) + '-' + parseInt(k.substr(6, 2), 10); },
    // date seçicide ay 0'dan başlar
    change(e) { this.key = '' + e.year + pad(parseInt(e.month, 10) + 1) + pad(parseInt(e.day, 10)); },
    done() { save('exam', this.key); this.home(); },
    onSwipe(e) { if (e.direction === 'right') this.home(); },
    home() { router.replace({ uri: 'pages/home/home' }); }
};
