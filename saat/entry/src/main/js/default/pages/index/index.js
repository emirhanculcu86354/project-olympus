import router from '@system.router';

export default {
    onShow() {
        setTimeout(function () { router.replace({ uri: 'pages/home/home' }); }, 400);
    }
};
