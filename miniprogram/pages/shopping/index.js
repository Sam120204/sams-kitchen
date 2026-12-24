const { kitchenPage } = require('../../utils/access');
const { loadCachedRows } = require('../../utils/cache');
const cookbook = require('../../utils/cookbook');
const { sticker } = require('../../utils/stickers');
const db = require('../../utils/db');
const { getMenuItems } = require('../../utils/dinner');
const { todayStr } = require('../../utils/date');
const { matchStock, stockKey } = require('../../utils/match');

kitchenPage({
  data: {
    name: '',
    items: [],
    bought: 0,
    generating: false,
    error: '',
    loading: true,
    saving: false
  },

  retry() {
    return this.loadItems();
  },

  onShow() {
    return this.loadItems();
  },

  onSync() {
    if (!this.data.generating) return this.loadItems(true);
  },

  onPullDownRefresh() {
    this.loadItems().then(() => wx.stopPullDownRefresh());
  },

  loadItems(quiet = false) {
    return loadCachedRows(this, 'shopping',
      () => db.list('shopping_list'),
      (rows) => ({
        bought: rows.filter((item) => item.checked).length,
        items: rows.map((item) => ({ ...item, sticker: sticker(item.name) }))
      }), '购物清单加载失败', { quiet });
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },

  async onAdd() {
    if (!this.data.member || this.data.saving) return;
    const name = this.data.name.trim();
    if (!name) {
      wx.showToast({ title: '请填写食材名称', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    try {
      await db.add('shopping_list', { name, quantity: '', checked: false });
      this.setData({ name: '' });
      await this.loadItems();
    } catch (err) {
      wx.showToast({ title: '添加失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  async onToggle(e) {
    if (!this.data.member) return;
    const item = e.currentTarget.dataset.item;
    try {
      await db.update('shopping_list', item._id, { checked: !item.checked });
      await this.loadItems();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  async onGenerateFromMenu() {
    if (!this.data.member) return;
    if (this.data.generating) return;
    this.setData({ generating: true });
    try {
      const date = todayStr();
      const [menuItems, recipeRes, stockRes, listRes] = await Promise.all([
        getMenuItems(date),
        db.list('recipes'),
        db.list('ingredients'),
        db.list('shopping_list')
      ]);
      const stock = stockRes;
      const recipes = recipeRes.concat(cookbook);
      const existing = new Set(listRes.filter((i) => !i.checked).map((i) => stockKey(i.name)));
      const missing = new Set();
      for (const m of menuItems) {
        const recipe = recipes.find((r) => r._id === m.recipeId);
        if (!recipe) continue;
        for (const name of matchStock(recipe, stock)) {
          if (!existing.has(stockKey(name))) missing.add(name);
          existing.add(stockKey(name));
        }
      }
      if (missing.size === 0) {
        wx.showToast({ title: '今晚的食材都安排好了', icon: 'none' });
        return;
      }
      await Promise.all(
        [...missing].map((name) =>
          db.add('shopping_list', { name, quantity: '', checked: false })
        )
      );
      wx.showToast({ title: `已生成 ${missing.size} 项`, icon: 'success' });
      await this.loadItems();
    } catch (err) {
      wx.showToast({ title: '生成失败', icon: 'none' });
    } finally {
      this.setData({ generating: false });
    }
  },

  onDelete(e) {
    if (!this.data.member) return;
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '移除食材',
      content: '确定删除吗？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await db.remove('shopping_list', id);
          await this.loadItems();
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
