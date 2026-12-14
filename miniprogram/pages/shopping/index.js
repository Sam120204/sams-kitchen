const { db, COLLECTIONS } = require('../../utils/db');
const { todayStr } = require('../../utils/date');
const { matchStock } = require('../../utils/match');

Page({
  data: {
    name: '',
    items: [],
    loading: true,
    saving: false
  },

  onShow() {
    this.loadItems();
  },

  onPullDownRefresh() {
    this.loadItems().then(() => wx.stopPullDownRefresh());
  },

  async loadItems() {
    this.setData({ loading: true });
    try {
      const res = await db
        .collection(COLLECTIONS.shoppingList)
        .orderBy('createdAt', 'desc')
        .get();
      this.setData({ items: res.data, loading: false });
    } catch (err) {
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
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
    try {
      const date = todayStr();
      const [menuRes, recipeRes, stockRes, listRes] = await Promise.all([
        db.collection(COLLECTIONS.menu).doc(date).get().catch(() => ({ data: [] })),
        db.collection(COLLECTIONS.recipes).get(),
        db.collection(COLLECTIONS.ingredients).get(),
        db.collection(COLLECTIONS.shoppingList).get()
      ]);
      const menuDoc = menuRes.data[0] || { items: [] };
      const stock = stockRes.data;
      const existing = new Set(listRes.data.map((i) => i.name.trim().toLowerCase()));
      const missing = new Set();
      for (const m of menuDoc.items || []) {
        const recipe = recipeRes.data.find((r) => r._id === m.recipeId);
        if (!recipe) continue;
        for (const name of matchStock(recipe, stock)) {
          if (!existing.has(name.trim().toLowerCase())) missing.add(name);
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
    }
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除清单项',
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
