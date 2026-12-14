const { db, COLLECTIONS, readAll } = require('../../utils/db');
const { recipeCards, categories, filters } = require('../../utils/recipeList');

Page({
  ...filters,
  data: {
    recipes: [], categories, category: '全部', query: '',
    loading: true, error: ''
  },

  retry() {
    return this.loadRecipes();
  },

  onShow() {
    this.loadRecipes();
  },

  onPullDownRefresh() {
    this.loadRecipes().finally(() => wx.stopPullDownRefresh());
  },

  async loadRecipes() {
    this.setData({ loading: true, error: '' });
    this.cards = recipeCards([]);
    this.filter();
    try {
      const custom = await readAll(() => db.collection(COLLECTIONS.recipes).orderBy('updatedAt', 'desc'));
      this.cards = recipeCards(custom);
      this.filter();
    } catch (err) {
      this.setData({ error: '自写菜谱暂未同步' });
    } finally {
      this.setData({ loading: false });
    }
  }
});
