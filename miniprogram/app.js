const config = require('./config');

App({
  onShow(options) {
    // A warm tab is shown again without another Page.onLoad.
    this.dinnerInvite = options && options.path === 'pages/menu/index' && options.query && options.query.dishes
      ? options.query : null;
  },

  onLaunch() {
    wx.cloud.init({
      env: config.cloudbaseEnv,
      traceUser: true
    });
  }
});
