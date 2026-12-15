const { kitchenPage } = require('../../utils/access');
const { cachedRecipes, refreshRecipes } = require('../../utils/customRecipes');
const { recipeCards, categories, filters } = require('../../utils/recipeList');

kitchenPage({
  ...filters,
  data: {
    recipes: recipeCards([]), categories: categories.filter((item) => item !== '自写'), category: '全部', query: '', error: ''
  },

  retry() { return this.loadRecipes(); },

  onShow() {
    this.setData({ categories: this.data.member ? categories : categories.filter((item) => item !== '自写') });
    return this.loadRecipes();
  },

  onSync() { return this.loadRecipes(true); },

  onPullDownRefresh() {
    this.loadRecipes().finally(() => wx.stopPullDownRefresh());
  },

  async loadRecipes(quiet = false) {
    const request = this.request = (this.request || 0) + 1;
    if (!this.cards) {
      this.cards = recipeCards(cachedRecipes());
      this.filter();
    }
    try {
      const custom = await refreshRecipes();
      if (request !== this.request) return;
      const fingerprint = JSON.stringify(custom);
      if (quiet && fingerprint === this.lastCustom && !this.data.error) return;
      this.lastCustom = fingerprint;
      this.cards = recipeCards(custom);
      this.filter();
      this.setData({ error: '' });
    } catch (err) {
      if (!quiet && request === this.request) this.setData({ error: '自写菜谱暂未同步' });
    }
  }
});
