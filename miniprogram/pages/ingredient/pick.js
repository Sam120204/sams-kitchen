const { categories, searchFoods } = require('../../utils/stickers');

Page({
  data: {
    categories,
    category: categories[0],
    query: '',
    foods: searchFoods(categories[0], '')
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
    const name = e.currentTarget.dataset.name || this.data.query.trim();
    wx.redirectTo({ url: `/pages/ingredient/edit?name=${encodeURIComponent(name)}` });
  }
});
