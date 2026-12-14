const { db, readAll, COLLECTIONS } = require('../../utils/db');
const { countdownLabel, todayStr, diffDays } = require('../../utils/date');
const { sticker } = require('../../utils/stickers');

function describeFood(item, today) {
  const days = item.suggestedEatDate ? diffDays(today, item.suggestedEatDate) : NaN;
  let label = '';
  if (Number.isFinite(days)) {
    if (days < 0) label = `已过${-days}天`;
    else if (days === 0) label = '今天';
    else if (days === 1) label = '明天';
    else label = `${days}天`;
  }
  return {
    ...item,
    sticker: item.stickerKey || sticker(item.name),
    label,
    urgent: days <= 1,
    countdown: label ? countdownLabel(item.suggestedEatDate) : ''
  };
}

Page({
  data: {
    total: 0,
    visible: [],
    filters: ['全部', '优先吃', '近 7 天新增'],
    selected: 0,
    listMode: false,
    loading: true,
    error: ''
  },

  onShow() {
    this.loadIngredients();
  },

  onPullDownRefresh() {
    this.loadIngredients().finally(() => wx.stopPullDownRefresh());
  },

  async loadIngredients() {
    this.setData({ loading: true, error: '' });
    try {
      const rows = await readAll(() => db.collection(COLLECTIONS.ingredients).orderBy('suggestedEatDate', 'asc'));
      const today = todayStr();
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const ingredients = rows.map((item) => describeFood(item, today));
      this.groups = [
        ingredients,
        ingredients.filter((item) => item.urgent),
        ingredients.filter((item) => item.createdAt && new Date(item.createdAt) >= weekAgo)
      ];
      this.setData({
        total: ingredients.length,
        counts: this.groups.map((group) => group.length),
        visible: this.groups[this.data.selected],
        loading: false
      });
    } catch (err) {
      this.setData({ loading: false, error: '冰箱暂时连不上' });
    }
  },

  selectGroup(e) {
    const selected = Number(e.currentTarget.dataset.index);
    this.setData({ selected, visible: this.groups[selected] });
  },

  toggleView() {
    this.setData({ listMode: !this.data.listMode });
  },

  goEdit(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/ingredient/edit?id=${id}` });
  }
});
