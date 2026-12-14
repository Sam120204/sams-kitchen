const { kitchenPage } = require('../../utils/access');
const { categories, searchFoods } = require('../../utils/stickers');

kitchenPage({
  data: {
    categories,
    category: categories[0],
    query: '',
    foods: searchFoods(categories[0], '')
  },

  onLoad(options) {
    if (options.mode === 'sticker') {
      this.setData({ choosing: true });
      wx.setNavigationBarTitle({ title: '换贴纸' });
    }
  },

  onSearch(e) {
    const query = e.detail.value.replace(/^\s+/, '');
    this.setData({ query, foods: searchFoods(this.data.category, query) });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },

  chooseCategory(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({ category, query: '', foods: searchFoods(category, '') });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },

  chooseFood(e) {
    if (this.data.choosing) {
      this.getOpenerEventChannel().emit('selected', e.currentTarget.dataset.key || '');
      wx.navigateBack();
      return;
    }
    const name = e.currentTarget.dataset.name || this.data.query.trim();
    wx.redirectTo({ url: `/pages/ingredient/edit?name=${encodeURIComponent(name)}` });
  }
}, true);
