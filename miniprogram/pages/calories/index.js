const { kitchenPage } = require('../../utils/access');
const { loadCachedRows } = require('../../utils/cache');
const { mealImage } = require('../../utils/recipeList');
const db = require('../../utils/db');
const { todayStr } = require('../../utils/date');

const { ranges, moveDate, periodFor, summarize } = require('../../utils/calorieTrend');

const MEALS = ['早餐', '午餐', '晚餐', '加餐'];

function showTrend(rows, date, rangeIndex) {
  const trend = summarize(rows, date, rangeIndex);
  return {
    ...trend,
    averageLabel: trend.days ? trend.average.toLocaleString('zh-CN') : '—',
    totalLabel: trend.days ? trend.total.toLocaleString('zh-CN') : '—'
  };
}

kitchenPage({
  data: {
    date: todayStr(), today: todayStr(), ranges, rangeIndex: 0, period: periodFor(todayStr(), 0),
    trend: null, expanded: false,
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
    // Page data is created once per app launch, which may have been yesterday.
    const { date, today, food } = this.data;
    if (today !== todayStr() && date === today && !food) this.setData({ date: todayStr() });
    return this.loadLogs();
  },

  onSync() {
    return this.loadLogs(true);
  },

  onPullDownRefresh() {
    this.loadLogs().finally(() => wx.stopPullDownRefresh());
  },

  detail(rows, date) {
    const logs = rows.filter((item) => item.date === date)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((item) => ({ ...item, image: mealImage(item.food) }));
    return { logs, total: logs.reduce((sum, item) => sum + (Number(item.calories) || 0), 0) };
  },

  loadLogs(quiet = false) {
    const { date, rangeIndex } = this.data;
    const period = periodFor(date, rangeIndex);
    const { start, end } = period;
    if (!quiet || this.data.today !== todayStr()) {
      this.setData({ period, today: todayStr(), canNext: end < todayStr() });
    }
    return loadCachedRows(this, 'calories',
      () => db.list('calorie_logs', start, end),
      (rows) => {
        this.rows = rows;
        const selected = this.data.date;
        return { ...this.detail(rows, selected), trend: showTrend(rows, selected, rangeIndex) };
      }, '饮食记录加载失败', { date: start + '/' + end, quiet });
  },

  selectDate(date, rangeIndex) {
    if (this.data.saving || date > todayStr()) return;
    const sameRange = rangeIndex === this.data.rangeIndex &&
      periodFor(date, rangeIndex).start === this.data.period.start;
    const update = { date, rangeIndex, expanded: false };
    if (date !== this.data.date) Object.assign(update, { editingId: '', food: '', amount: '', calories: '' });
    if (sameRange && this.rows && !this.data.loading && !this.data.error) {
      this.setData({ ...update, ...this.detail(this.rows, date), trend: showTrend(this.rows, date, rangeIndex) });
      return;
    }
    this.setData({ ...update, loading: true, error: '' });
    return this.loadLogs();
  },

  onDateChange(e) { return this.selectDate(e.detail.value, this.data.rangeIndex); },

  onRange(e) { return this.selectDate(this.data.date, Number(e.currentTarget.dataset.index)); },

  movePeriod(e) {
    const { date, rangeIndex } = this.data;
    const next = moveDate(date, rangeIndex, Number(e.currentTarget.dataset.direction));
    return this.selectDate(next > todayStr() ? todayStr() : next, rangeIndex);
  },

  onBar(e) {
    const bar = this.data.trend.bars[e.currentTarget.dataset.index];
    if (!bar) return;
    return this.selectDate(bar.date, this.data.rangeIndex > 1 ? 1 : this.data.rangeIndex);
  },

  toggleRecords() { this.setData({ expanded: !this.data.expanded }); },

  onRecord(e) {
    return this.selectDate(e.currentTarget.dataset.date, Math.min(1, this.data.rangeIndex));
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
    if (!this.data.member) return;
    const { editingId, date, meals, mealIndex, food, amount, calories } = this.data;
    if (!food.trim()) {
      wx.showToast({ title: '请填写食物', icon: 'none' });
      return;
    }
    if (this.data.saving) return;
    if (calories && (!/^\d+$/.test(calories) || !Number.isSafeInteger(Number(calories)))) {
      return wx.showToast({ title: '热量请填写整数', icon: 'none' });
    }
    this.setData({ saving: true });
    const data = {
      date,
      meal: meals[mealIndex],
      food: food.trim(),
      amount: amount.trim(),
      calories: Number(calories) || 0
    };
    try {
      if (editingId) {
        await db.update('calorie_logs', editingId, data);
      } else {
        await db.add('calorie_logs', data);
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
    if (!this.data.member) return;
    const item = e.currentTarget.dataset.item;
    const mealIndex = MEALS.indexOf(item.meal);
    this.setData({
      editingId: item._id,
      mealIndex: mealIndex >= 0 ? mealIndex : 2,
      food: item.food || '',
      amount: item.amount || '',
      calories: String(item.calories || '')
    });
    wx.pageScrollTo({ selector: '#logForm' });
  },

  onCancelEdit() {
    this.setData({ food: '', amount: '', calories: '', editingId: '' });
  },

  onDelete(e) {
    if (!this.data.member) return;
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除记录',
      content: '确定删除这条热量记录吗？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await db.remove('calorie_logs', id);
          if (this.data.editingId === id) this.onCancelEdit();
          await this.loadLogs();
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
