const { db, COLLECTIONS } = require('../../utils/db');

Page({
  data: {
    ingredients: [],
    loading: true,
    error: ''
  },

  onLoad() {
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
      this.setData({ ingredients: res.data, loading: false });
    } catch (err) {
      this.setData({
        loading: false,
        error: '库存加载失败，请检查云开发环境配置与成员权限'
      });
    }
  }
});
