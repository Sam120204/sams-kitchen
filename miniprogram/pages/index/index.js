const { kitchenPage } = require('../../utils/access');
const { loadCachedRows } = require('../../utils/cache');
const db = require('../../utils/db');
const { countdownLabel, todayStr, diffDays } = require('../../utils/date');
const { sticker } = require('../../utils/stickers');
const { locations, defaultLocation } = require('../../utils/storage');

const zones = ['全部', ...locations];
const PAGE_SIZE = 9;

function viewState(items, listMode, current = 0) {
  const pages = [];
  if (!listMode) {
    for (let i = 0; i < items.length; i += PAGE_SIZE) {
      pages.push({ index: pages.length, items: items.slice(i, i + PAGE_SIZE) });
    }
  }
  const shelfIndex = Math.max(0, Math.min(current, Math.ceil(items.length / PAGE_SIZE) - 1));
  return {
    showList: listMode && items.length > 0,
    listItems: listMode ? items : [],
    shelfPages: pages,
    shelfIndex,
    shelfRows: pages.length ? Math.ceil(pages[shelfIndex].items.length / 3) : 0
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
    location: item.location || defaultLocation(item.name),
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
    zones, zone: 0, counts: [0, 0, 0, 0],
    filters: ['全部食材', '优先吃', '近 7 天新增'],
    selected: 0,
    listMode: false,
    loading: true,
    error: ''
  },

  onShow() {
    return this.loadIngredients();
  },

  onSync() {
    return this.loadIngredients(true);
  },

  onPullDownRefresh() {
    this.loadIngredients().finally(() => wx.stopPullDownRefresh());
  },

  loadIngredients(quiet = false) {
    return loadCachedRows(this, 'ingredients',
      () => db.list('ingredients'),
      (rows) => {
        const today = todayStr();
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const ingredients = rows.map((item) => describeFood(item, today));
        this.byZone = zones.map((zone, i) => i ? ingredients.filter((item) => item.location === zone) : ingredients);
        this.weekAgo = weekAgo;
        return {
          total: ingredients.length,
          urgentCount: ingredients.filter((item) => item.urgent).length,
          counts: this.byZone.map((items) => items.length),
          ...this.filteredState(this.data.zone, this.data.selected, this.data.shelfIndex)
        };
      }, '冰箱暂时连不上', { quiet: quiet === true });
  },

  filteredState(zone, selected, index = 0) {
    const items = this.byZone[zone];
    const groups = [
      items,
      items.filter((item) => item.urgent),
      items.filter((item) => item.createdAt && new Date(item.createdAt) >= this.weekAgo)
    ];
    this.visibleItems = groups[selected];
    return {
      zone, selected,
      filterOptions: this.data.filters.map((label, i) => label + ' · ' + groups[i].length + ' 样'),
      ...viewState(this.visibleItems, this.data.listMode, index)
    };
  },

  selectZone(e) {
    const zone = Number(e.currentTarget.dataset.index);
    if (!this.byZone || zone === this.data.zone) return;
    this.setData(this.filteredState(zone, this.data.selected));
  },

  selectGroup(e) {
    const selected = Number(e.detail.value);
    if (selected === this.data.selected) return;
    this.setData(this.filteredState(this.data.zone, selected));
  },

  resetFilters() {
    this.setData(this.filteredState(0, 0));
  },

  toggleView() {
    const { listMode, shelfIndex } = this.data;
    this.setData({ listMode: !listMode, ...viewState(this.visibleItems, !listMode, shelfIndex) });
  },

  onShelfChange(e) {
    // Ignore change events from resetting current after a filter or refresh.
    if (e.detail.source === 'touch') this.showShelf(e.detail.current);
  },

  turnShelf(e) {
    this.showShelf(this.data.shelfIndex + Number(e.currentTarget.dataset.step));
  },

  showShelf(index) {
    const page = this.data.shelfPages[index];
    if (page) this.setData({ shelfIndex: index, shelfRows: Math.ceil(page.items.length / 3) });
  },

  goEdit(e) {
    if (!this.data.member) return;
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/ingredient/edit?id=${id}` });
  }
});
