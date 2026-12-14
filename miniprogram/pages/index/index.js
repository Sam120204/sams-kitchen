const { kitchenPage } = require('../../utils/access');
const { loadCachedRows } = require('../../utils/cache');
const db = require('../../utils/db');
const { countdownLabel, todayStr, diffDays } = require('../../utils/date');
const { sticker } = require('../../utils/stickers');

const PAGE_SIZE = 9;

function viewState(items, listMode, current = 0) {
  const pages = [];
  if (!listMode) {
    for (let i = 0; i < items.length; i += PAGE_SIZE) {
      pages.push({ index: pages.length, items: items.slice(i, i + PAGE_SIZE) });
    }
  }
  return {
    listItems: listMode ? items : [],
    shelfPages: pages,
    shelfIndex: Math.min(current, Math.max(0, Math.ceil(items.length / PAGE_SIZE) - 1))
  };
}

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

kitchenPage({
  data: {
    total: 0,
    listItems: [],
    shelfPages: [],
    shelfIndex: 0,
    filters: ['全部', '优先吃', '近 7 天新增'],
    selected: 0,
    listMode: false,
    loading: true,
    error: ''
  },

  onShow() {
    return this.loadIngredients();
  },

  onPullDownRefresh() {
    this.loadIngredients().finally(() => wx.stopPullDownRefresh());
  },

  loadIngredients() {
    return loadCachedRows(this, 'ingredients',
      () => db.list('ingredients'),
      (rows) => {
        const today = todayStr();
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const ingredients = rows.map((item) => describeFood(item, today));
        this.groups = [
          ingredients,
          ingredients.filter((item) => item.urgent),
          ingredients.filter((item) => item.createdAt && new Date(item.createdAt) >= weekAgo)
        ];
        return {
          total: ingredients.length,
          counts: this.groups.map((group) => group.length),
          ...viewState(this.groups[this.data.selected], this.data.listMode, this.data.shelfIndex)
        };
      }, '冰箱暂时连不上');
  },

  selectGroup(e) {
    const selected = Number(e.currentTarget.dataset.index);
    if (selected === this.data.selected) return;
    this.setData({ selected, ...viewState(this.groups[selected], this.data.listMode) });
  },

  toggleView() {
    const { listMode, selected, shelfIndex } = this.data;
    this.setData({ listMode: !listMode, ...viewState(this.groups[selected], !listMode, shelfIndex) });
  },

  onShelfChange(e) {
    // Ignore change events from resetting current after a filter or refresh.
    if (e.detail.source === 'touch') this.showShelf(e.detail.current);
  },

  turnShelf(e) {
    this.showShelf(this.data.shelfIndex + Number(e.currentTarget.dataset.step));
  },

  showShelf(index) {
    if (this.data.shelfPages[index]) this.setData({ shelfIndex: index });
  },

  goEdit(e) {
    if (!this.data.member) return;
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/ingredient/edit?id=${id}` });
  }
});
