const { db, COLLECTIONS } = require('../../utils/db');
const { countdownLabel, todayStr, diffDays } = require('../../utils/date');

Page({
  data: {
    date: todayStr(),
    ingredients: [],
    loading: true,
    error: '',
    stats: { added7d: 0, inStock: 0, urgent: 0 }
  },

  retry() {
    return this.loadIngredients();
  },

  onShow() {
    this.setData({ date: todayStr() });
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
      const today = todayStr();
      const ingredients = res.data.map((item) => ({
        ...item,
        urgent: Boolean(item.suggestedEatDate && diffDays(today, item.suggestedEatDate) <= 1),
        countdown: item.suggestedEatDate ? countdownLabel(item.suggestedEatDate) : ''
      }));
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const stats = {
        added7d: res.data.filter((item) => {
          const created = item.createdAt ? new Date(item.createdAt) : null;
          return created && created >= sevenDaysAgo;
        }).length,
        inStock: res.data.length,
        urgent: ingredients.filter((item) => item.urgent).length
      };
      this.setData({ ingredients, stats, loading: false });
    } catch (err) {
      this.setData({
        loading: false,
        error: '库存加载失败'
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
