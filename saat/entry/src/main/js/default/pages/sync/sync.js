import router from '@system.router';
import brightness from '@system.brightness';
import { load, save, dayKey } from '../../common/store.js';

export default {
    data: { url: '', info: '' },
    onInit() {
        var self = this;
        brightness.setKeepScreenOn({ keepScreenOn: true });
        load('log', '', function (log) {
            load('wat', dayKey() + '.0', function (wat) {
                var n = log ? log.split('_').length : 0;
                self.info = (n ? n + ' seans · ' : '') + 'su ' + (parseInt(wat.split('.')[1], 10) / 1000).toFixed(2).replace('.', ',') + ' L';
                // Telefondaki karşılığı: js/57-saat.js
                self.url = 'olympus://saat?v=1&w=' + wat + (log ? '&s=' + log : '');
            });
        });
    },
    onDestroy() { brightness.setKeepScreenOn({ keepScreenOn: false }); },
    clear() { save('log', ''); this.home(); },
    onSwipe(e) { if (e.direction === 'right') this.home(); },
    home() { router.replace({ uri: 'pages/home/home' }); }
};
