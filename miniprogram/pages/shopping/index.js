const cookbook = require('../../utils/cookbook');
const { sticker } = require('../../utils/stickers');
const { db, readAll, COLLECTIONS, getMenuItems } = require('../../utils/db');
const { todayStr } = require('../../utils/date');
const { matchStock, stockKey } = require('../../utils/match');

Page({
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
    this.loadItems();
  },

  onPullDownRefresh() {
    this.loadItems().then(() => wx.stopPullDownRefresh());
  },

  async loadItems() {
    this.setData({ loading: true, error: '' });
    try {
      const rows = await readAll(() => db.collection(COLLECTIONS.shoppingList).orderBy('createdAt', 'desc'));
      const bought = rows.filter((item) => item.checked).length;
      const items = rows.map((item) => ({ ...item, sticker: sticker(item.name) }));
      this.setData({ items, bought, loading: false });
    } catch (err) {
      this.setData({ loading: false, error: '购物清单加载失败' });
    }
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },

  async onAdd() {
    const name = this.data.name.trim();
    if (!name) {
      wx.showToast({ title: '请填写食材名称', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    try {
      await db.collection(COLLECTIONS.shoppingList).add({
        data: { name, quantity: '', checked: false, createdAt: db.serverDate() }
      });
      this.setData({ name: '' });
      await this.loadItems();
    } catch (err) {
      wx.showToast({ title: '添加失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  async onToggle(e) {
    const item = e.currentTarget.dataset.item;
    try {
      await db.collection(COLLECTIONS.shoppingList).doc(item._id).update({
        data: { checked: !item.checked }
      });
      await this.loadItems();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  async onGenerateFromMenu() {
    if (this.data.generating) return;
    this.setData({ generating: true });
    try {
      const date = todayStr();
      const [menuItems, recipeRes, stockRes, listRes] = await Promise.all([
        getMenuItems(date),
        readAll(() => db.collection(COLLECTIONS.recipes)),
        readAll(() => db.collection(COLLECTIONS.ingredients)),
        readAll(() => db.collection(COLLECTIONS.shoppingList))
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
        wx.showToast({ title: '今晚菜单没有缺失食材', icon: 'none' });
        return;
      }
      await Promise.all(
        [...missing].map((name) =>
          db.collection(COLLECTIONS.shoppingList).add({
            data: { name, quantity: '', checked: false, createdAt: db.serverDate() }
          })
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
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '移除食材',
      content: '确定删除吗？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await db.collection(COLLECTIONS.shoppingList).doc(id).remove();
          await this.loadItems();
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
