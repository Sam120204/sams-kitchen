const { recipeCards, categories, filters } = require('../../utils/recipeList');
const { db, readAll, COLLECTIONS, getMenuItems } = require('../../utils/db');
const { todayStr } = require('../../utils/date');
const { matchStock, usesUrgentIngredient } = require('../../utils/match');

Page({
  ...filters,
  data: {
    categories, category: '全部', query: '',
    date: todayStr(),
    recipes: [],
    menuItems: [],
    updating: false,
    loading: true,
    error: ''
  },

  retry() {
    return this.loadAll();
  },

  onShow() {
    this.setData({ date: todayStr() });
    this.loadAll();
  },

  onPullDownRefresh() {
    this.loadAll().then(() => wx.stopPullDownRefresh());
  },

  async loadAll() {
    this.setData({ loading: true, error: '' });
    this.cards = recipeCards([]);
    this.filter();
    try {
      const [custom, stock, menuItems] = await Promise.all([
        readAll(() => db.collection(COLLECTIONS.recipes).orderBy('updatedAt', 'desc')),
        readAll(() => db.collection(COLLECTIONS.ingredients)),
        getMenuItems(this.data.date)
      ]);
      const selectedIds = new Set(menuItems.map((i) => i.recipeId));
      this.cards = recipeCards(custom).map((r) => {
        const missing = matchStock(r, stock);
        return {
          ...r, canMake: missing.length === 0, missingText: missing.join('、'),
          preview: missing.length > 2 ? missing[0] + '等 ' + missing.length + ' 样' : '',
          urgent: usesUrgentIngredient(r, stock), selected: selectedIds.has(r._id)
        };
      });
      this.filter();
      this.setData({ menuItems, loading: false });
    } catch (err) {
      this.setData({ loading: false, error: '库存与菜单暂未同步' });
    }
  },

  expandMissing(e) {
    const index = e.currentTarget.dataset.index;
    const recipe = this.data.recipes[index];
    this.setData({ ['recipes[' + index + '].expanded']: !recipe.expanded });
  },

  async onToggle(e) {
    const id = e.currentTarget.dataset.id;
    const recipe = this.data.recipes.find((r) => r._id === id);
    if (!recipe || this.data.updating || this.data.loading || this.data.error) return;
    this.setData({ updating: true });
    const items = this.data.menuItems.filter((i) => i.recipeId !== id);
    if (!recipe.selected) {
      items.push({ recipeId: id, title: recipe.title });
    }
    try {
      await db.collection(COLLECTIONS.menu).doc(this.data.date).set({
        data: {
          date: this.data.date,
          items,
          updatedAt: db.serverDate()
        }
      });
      this.cards = this.cards.map((r) => r._id === id ? { ...r, selected: !r.selected } : r);
      this.setData({ menuItems: items });
      this.filter();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    } finally {
      this.setData({ updating: false });
    }
  }
});
