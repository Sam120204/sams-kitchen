const { db, COLLECTIONS } = require('../../utils/db');

Page({
  data: {
    recipes: [],
    loading: true,
    error: ''
  },

  onShow() {
    this.loadRecipes();
  },

  onPullDownRefresh() {
    this.loadRecipes().then(() => wx.stopPullDownRefresh());
  },

  async loadRecipes() {
    this.setData({ loading: true, error: '' });
    try {
      const res = await db
        .collection(COLLECTIONS.recipes)
        .orderBy('updatedAt', 'desc')
        .get();
      this.setData({ recipes: res.data, loading: false });
    } catch (err) {
      this.setData({
        loading: false,
        error: '菜谱加载失败，请检查云开发环境配置与成员权限'
      });
    }
  },

  goAdd() {
    wx.navigateTo({ url: '/pages/recipes/edit' });
  },

  goEdit(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/recipes/edit?id=${id}` });
  }
});
