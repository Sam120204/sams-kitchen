const config = require('./config');
const access = require('./utils/access');

App({
  onLaunch() {
    wx.cloud.init({ env: config.cloudbaseEnv, traceUser: true });
  },
  onShow() {
    access.resume();
  },
  onHide() {
    access.suspend();
  }
});
