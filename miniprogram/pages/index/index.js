const { db, COLLECTIONS } = require('../../utils/db');
const { countdownLabel } = require('../../utils/date');

Page({
  data: {
    ingredients: [],
    loading: true,
    error: ''
  },

  onShow() {
    this.loadIngredients();
  },

  onPullDownRefresh() {
    this.loadIngredients().then(() => wx.stopPullDownRefresh());
  },

  async loadIngredients() {
    this.setData({ loading: true, error: '' });
    try {
      const res = await db
        .collection(COLLECTIONS.ingredients)
        .orderBy('suggestedEatDate', 'asc')
        .get();
      const ingredients = res.data.map((item) => ({
        ...item,
        countdown: item.suggestedEatDate ? countdownLabel(item.suggestedEatDate) : ''
      }));
      this.setData({ ingredients, loading: false });
    } catch (err) {
      this.setData({
        loading: false,
        error: '库存加载失败，请检查云开发环境配置与成员权限'
      });
    }
  },

  goAdd() {
    wx.navigateTo({ url: '/pages/ingredient/edit' });
  },

  goCamera() {
    wx.navigateTo({ url: '/pages/camera/index' });
  },

  goShopping() {
    wx.navigateTo({ url: '/pages/shopping/index' });
  },

  goEdit(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/ingredient/edit?id=${id}` });
  }
});
