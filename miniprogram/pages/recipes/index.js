const { sticker } = require('../../utils/stickers');
const { db, COLLECTIONS } = require('../../utils/db');

Page({
  data: {
    recipes: [],
    loading: true,
    error: ''
  },

  retry() {
    return this.loadRecipes();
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
      const recipes = res.data.map((recipe) => {
        const names = (recipe.ingredients || []).map((item) => item.name).filter(Boolean);
        return { ...recipe, sticker: sticker(names[0] || recipe.title), summary: names.join('、') };
      });
      this.setData({ recipes, loading: false });
    } catch (err) {
      this.setData({
        loading: false,
        error: '菜谱加载失败'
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
