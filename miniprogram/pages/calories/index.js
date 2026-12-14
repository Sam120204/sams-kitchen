const { mealImage } = require('../../utils/recipeList');
const { db, COLLECTIONS } = require('../../utils/db');
const { todayStr } = require('../../utils/date');

const MEALS = ['早餐', '午餐', '晚餐', '加餐'];

Page({
  data: {
    date: todayStr(),
    meals: MEALS,
    mealIndex: 2,
    food: '',
    amount: '',
    calories: '',
    editingId: '',
    logs: [],
    total: 0,
    error: '',
    loading: true,
    saving: false
  },

  retry() {
    return this.loadLogs();
  },

  onShow() {
    this.loadLogs();
  },

  onPullDownRefresh() {
    this.loadLogs().finally(() => wx.stopPullDownRefresh());
  },

  async loadLogs() {
    const date = this.data.date;
    this.setData({ loading: true, error: '' });
    try {
      const res = await db
        .collection(COLLECTIONS.calorieLogs)
        .where({ date })
        .orderBy('createdAt', 'asc')
        .get();
      if (date !== this.data.date) return;
      const total = res.data.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
      const logs = res.data.map((item) => ({ ...item, image: mealImage(item.food) }));
      this.setData({ logs, total, loading: false });
    } catch (err) {
      if (date !== this.data.date) return;
      this.setData({ loading: false, error: '饮食记录加载失败' });
    }
  },

  onDateChange(e) {
    this.setData({ date: e.detail.value, editingId: '', food: '', amount: '', calories: '' });
    this.loadLogs();
  },

  onMealChange(e) {
    this.setData({ mealIndex: Number(e.currentTarget.dataset.index) });
  },

  onFoodInput(e) {
    this.setData({ food: e.detail.value });
  },

  onAmountInput(e) {
    this.setData({ amount: e.detail.value });
  },

  onCaloriesInput(e) {
    this.setData({ calories: e.detail.value });
  },

  async onSave() {
    const { editingId, date, meals, mealIndex, food, amount, calories } = this.data;
    if (!food.trim()) {
      wx.showToast({ title: '请填写食物', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    const data = {
      date,
      meal: meals[mealIndex],
      food: food.trim(),
      amount: amount.trim(),
      calories: Number(calories) || 0,
      updatedAt: db.serverDate()
    };
    try {
      if (editingId) {
        await db.collection(COLLECTIONS.calorieLogs).doc(editingId).update({ data });
      } else {
        await db.collection(COLLECTIONS.calorieLogs).add({
          data: { ...data, createdAt: db.serverDate() }
        });
      }
      this.setData({ food: '', amount: '', calories: '', editingId: '' });
      await this.loadLogs();
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  onEdit(e) {
    const item = e.currentTarget.dataset.item;
    const mealIndex = MEALS.indexOf(item.meal);
    this.setData({
      editingId: item._id,
      mealIndex: mealIndex >= 0 ? mealIndex : 2,
      food: item.food || '',
      amount: item.amount || '',
      calories: String(item.calories || '')
    });
    wx.pageScrollTo({ scrollTop: 0 });
  },

  onCancelEdit() {
    this.setData({ food: '', amount: '', calories: '', editingId: '' });
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除记录',
      content: '确定删除这条热量记录吗？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await db.collection(COLLECTIONS.calorieLogs).doc(id).remove();
          if (this.data.editingId === id) this.onCancelEdit();
          await this.loadLogs();
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
