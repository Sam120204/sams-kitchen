const { sticker } = require('../../utils/stickers');
const { db, COLLECTIONS, getMenuItems } = require('../../utils/db');
const { todayStr } = require('../../utils/date');
const { matchStock, usesUrgentIngredient } = require('../../utils/match');

Page({
  data: {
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
    try {
      const [recipeRes, stockRes, menuItems] = await Promise.all([
        db.collection(COLLECTIONS.recipes).orderBy('updatedAt', 'desc').get(),
        db.collection(COLLECTIONS.ingredients).get(),
        getMenuItems(this.data.date)
      ]);
      const stock = stockRes.data;
      const selectedIds = new Set(menuItems.map((i) => i.recipeId));
      const recipes = recipeRes.data.map((r) => {
        const missing = matchStock(r, stock);
        return {
          ...r,
          ingredients: (r.ingredients || []).map((item, position) => ({
            ...item,
            position,
            sticker: sticker(item.name),
            missing: missing.includes(item.name)
          })),
          missingText: missing.join('、'),
          canMake: missing.length === 0,
          urgent: usesUrgentIngredient(r, stock),
          selected: selectedIds.has(r._id)
        };
      });
      this.setData({
        recipes,
        menuItems,
        loading: false
      });
    } catch (err) {
      this.setData({
        loading: false,
        error: '菜单加载失败'
      });
    }
  },

  async onToggle(e) {
    const id = e.currentTarget.dataset.id;
    const recipe = this.data.recipes.find((r) => r._id === id);
    if (!recipe || this.data.updating) return;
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
      await this.loadAll();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    } finally {
      this.setData({ updating: false });
    }
  },

  goRecipe(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/recipes/edit?id=${id}` });
  }
});
