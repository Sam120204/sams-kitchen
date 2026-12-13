const { db, COLLECTIONS } = require('../../utils/db');
const { todayStr } = require('../../utils/date');

Page({
  data: {
    id: '',
    name: '',
    quantity: '',
    suggestedEatDate: todayStr(),
    packageDate: '',
    saving: false
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ id: options.id });
      wx.setNavigationBarTitle({ title: '编辑食材' });
      this.loadIngredient(options.id);
    } else {
      wx.setNavigationBarTitle({ title: '添加食材' });
    }
  },

  async loadIngredient(id) {
    try {
      const res = await db.collection(COLLECTIONS.ingredients).doc(id).get();
      const item = res.data[0] || {};
      this.setData({
        name: item.name || '',
        quantity: item.quantity || '',
        suggestedEatDate: item.suggestedEatDate || todayStr(),
        packageDate: item.packageDate || ''
      });
    } catch (err) {
      wx.showToast({ title: '食材加载失败', icon: 'none' });
    }
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },

  onQuantityInput(e) {
    this.setData({ quantity: e.detail.value });
  },

  onSuggestedDateChange(e) {
    this.setData({ suggestedEatDate: e.detail.value });
  },

  onPackageDateChange(e) {
    this.setData({ packageDate: e.detail.value });
  },

  async onSave() {
    const { id, name, quantity, suggestedEatDate, packageDate } = this.data;
    if (!name.trim()) {
      wx.showToast({ title: '请填写食材名称', icon: 'none' });
      return;
    }
    if (!suggestedEatDate) {
      wx.showToast({ title: '请选择建议食用日期', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    const data = {
      name: name.trim(),
      quantity: quantity.trim(),
      suggestedEatDate,
      packageDate: packageDate || null,
      updatedAt: db.serverDate()
    };
    try {
      if (id) {
        await db.collection(COLLECTIONS.ingredients).doc(id).update({ data });
      } else {
        await db.collection(COLLECTIONS.ingredients).add({
          data: { ...data, createdAt: db.serverDate() }
        });
      }
      wx.navigateBack();
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  onDelete() {
    const { id } = this.data;
    if (!id) return;
    wx.showModal({
      title: '删除食材',
      content: '确定删除这条食材吗？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await db.collection(COLLECTIONS.ingredients).doc(id).remove();
          wx.navigateBack();
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
