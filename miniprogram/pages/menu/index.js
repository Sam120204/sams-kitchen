const { db, COLLECTIONS } = require('../../utils/db');
const { todayStr } = require('../../utils/date');
const { matchStock, usesUrgentIngredient } = require('../../utils/match');

Page({
  data: {
    date: todayStr(),
    recipes: [],
    menuItems: [],
    loading: true,
    error: ''
  },

  onShow() {
    this.loadAll();
  },

  onPullDownRefresh() {
    this.loadAll().then(() => wx.stopPullDownRefresh());
  },

  async loadAll() {
    this.setData({ loading: true, error: '' });
    try {
      const [recipeRes, stockRes, menuRes] = await Promise.all([
        db.collection(COLLECTIONS.recipes).orderBy('updatedAt', 'desc').get(),
        db.collection(COLLECTIONS.ingredients).get(),
        db.collection(COLLECTIONS.menu).doc(this.data.date).get().catch(() => ({ data: [] }))
      ]);
      const stock = stockRes.data;
      const menuDoc = menuRes.data[0] || { items: [] };
      const selectedIds = new Set((menuDoc.items || []).map((i) => i.recipeId));
      const recipes = recipeRes.data.map((r) => {
        const missing = matchStock(r, stock);
        return {
          ...r,
          missing,
          canMake: missing.length === 0,
          urgent: usesUrgentIngredient(r, stock),
          selected: selectedIds.has(r._id)
        };
      });
      this.setData({
        recipes,
        menuItems: menuDoc.items || [],
        loading: false
      });
    } catch (err) {
      this.setData({
        loading: false,
        error: '加载失败，请检查云开发环境配置与成员权限'
      });
    }
  },

  async onToggle(e) {
    const id = e.currentTarget.dataset.id;
    const recipe = this.data.recipes.find((r) => r._id === id);
    if (!recipe) return;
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
    }
  },

  goRecipe(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/recipes/edit?id=${id}` });
  }
});
