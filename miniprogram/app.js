const config = require('./config');

App({
  onLaunch() {
    wx.cloud.init({
      env: config.cloudbaseEnv,
      traceUser: true
    });
  }
});
