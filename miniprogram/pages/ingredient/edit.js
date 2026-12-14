const { sticker } = require('../../utils/stickers');
const { db, COLLECTIONS } = require('../../utils/db');
const { todayStr, localDate, diffDays } = require('../../utils/date');
const { locations, defaultLocation, estimate } = require('../../utils/storage');

function parts(quantity) {
  return String(quantity).trim().match(/^(\d+(?:\.\d+)?)\s*([^\d]*)$/);
}

function priceInfo(quantity, price) {
  const match = parts(quantity);
  const valid = /^\d{1,7}(?:\.\d{1,2})?$/.test(price);
  const total = valid && match ? (Math.round(Number(price) * 100) * Number(match[1]) / 100).toFixed(2) : '';
  return { total, unit: match && match[2] || '份' };
}

Page({
  data: {
    id: '', loading: false, error: '', saving: false,
    name: '', sticker: 'jar', stickerKey: '', renaming: false,
    quantity: '1', unitPrice: '', unit: '份', total: '',
    locations, location: '冷藏', today: '', purchaseDate: '', packageDate: '',
    extrasOpen: false, automatic: true, suggestedEatDate: '', manualDate: '', estimateDate: ''
  },

  onLoad(options) {
    this.setData({ today: todayStr() });
    wx.setNavigationBarTitle({ title: options.id ? '编辑食材' : '添加食材' });
    if (options.id) {
      this.setData({ id: options.id });
      return this.loadIngredient(options.id);
    }
    const name = decodeURIComponent(options.name || '');
    this.refresh({ name, location: defaultLocation(name), purchaseDate: todayStr(), renaming: !name });
  },

  retry() {
    return this.loadIngredient(this.data.id);
  },

  async loadIngredient(id) {
    this.setData({ loading: true, error: '' });
    try {
      const res = await db.collection(COLLECTIONS.ingredients).doc(id).get();
      const item = Array.isArray(res.data) ? res.data[0] : res.data;
      if (!item) return this.setData({ error: '找不到这条记录' });
      const created = new Date(item.createdAt);
      const purchaseDate = item.purchaseDate || (Number.isFinite(created.getTime()) ? localDate(created) : todayStr());
      this.locationChosen = true;
      this.originalDate = item.suggestedEatDate;
      this.originalPurchase = purchaseDate;
      this.refresh({
        name: item.name || '', stickerKey: item.stickerKey || '',
        location: item.location || defaultLocation(item.name),
        quantity: String(item.quantity || ''), purchaseDate,
        unitPrice: item.unitPrice == null ? '' : String(item.unitPrice),
        manualDate: item.automatic === true ? '' : item.suggestedEatDate || '', automatic: item.automatic === true,
        packageDate: item.packageDate || '', extrasOpen: item.unitPrice != null || !!item.packageDate
      });
    } catch (err) {
      this.setData({ error: '食材加载失败' });
    } finally {
      this.setData({ loading: false });
    }
  },

  refresh(change) {
    const state = { ...this.data, ...change };
    const { name, location, purchaseDate, automatic, manualDate, quantity, unitPrice } = state;
    const estimateDate = estimate(name, location, purchaseDate);
    const suggestedEatDate = automatic ? estimateDate : manualDate;
    const days = suggestedEatDate ? diffDays(todayStr(), suggestedEatDate) : null;
    const monthLabel = suggestedEatDate ? Number(suggestedEatDate.slice(5, 7)) + ' 月' : '自选';
    const dayLabel = suggestedEatDate ? Number(suggestedEatDate.slice(8)) : '+';
    const remaining = days === null ? '' : days < 0 ? '已过提醒日 ' + -days + ' 天' :
      days === 0 ? '今天提醒' : days === 1 ? '明天提醒' : days + ' 天后提醒';
    this.setData({
      ...change, sticker: state.stickerKey || sticker(name), estimateDate,
      suggestedEatDate, remaining, monthLabel, dayLabel, overdue: days < 0, ...priceInfo(quantity, unitPrice)
    });
  },

  toggleExtras() { this.setData({ extrasOpen: !this.data.extrasOpen }); },

  showStorageInfo() {
    wx.showModal({
      title: '储存说明',
      content: '参考美国农业部 FoodKeeper 对同类食材的建议，从购买日按新购、未开封且持续妥善储存估算。冷藏不高于 4°C，冷冻不高于 −18°C。冷冻日期主要反映品质。干豆按未泡发计算，熟饭需及时冷藏。请优先遵循包装和开封后的储存说明。',
      showCancel: false, confirmText: '知道了'
    });
  },

  rename() { this.setData({ renaming: true }); },
  finishRename() { this.setData({ renaming: !this.data.name.trim() }); },
  cancel() { wx.navigateBack(); },

  changeSticker() {
    wx.navigateTo({
      url: '/pages/ingredient/pick?mode=sticker',
      events: { selected: (stickerKey) => this.refresh({ stickerKey }) }
    });
  },

  onNameInput(e) {
    const name = e.detail.value;
    this.refresh(this.locationChosen ? { name } : { name, location: defaultLocation(name) });
  },

  chooseLocation(e) {
    this.locationChosen = true;
    this.refresh({ location: e.currentTarget.dataset.location });
  },

  onQuantityInput(e) { this.refresh({ quantity: e.detail.value }); },
  onPriceInput(e) { this.refresh({ unitPrice: e.detail.value }); },

  changeAmount(e) {
    const match = parts(this.data.quantity || '0');
    if (!match) return wx.showToast({ title: '请用数字加单位，如 3 个', icon: 'none' });
    const amount = Math.round((Number(match[1]) + Number(e.currentTarget.dataset.delta)) * 1000) / 1000;
    if (amount > 0) this.refresh({ quantity: String(amount) + (match[2] ? ' ' + match[2] : '') });
  },

  onPurchase(e) { this.refresh({ purchaseDate: e.detail.value }); },
  useEstimate() { this.refresh({ automatic: true }); },
  onSuggestedDateChange(e) { this.refresh({ manualDate: e.detail.value, automatic: false }); },
  onPackageDateChange(e) { this.setData({ packageDate: e.detail.value }); },
  clearPackage() { this.setData({ packageDate: '' }); },

  async onSave() {
    const { id, name, stickerKey, quantity, unitPrice, purchaseDate, location,
      automatic, suggestedEatDate, packageDate, saving } = this.data;
    if (saving) return;
    const reject = (title) => wx.showToast({ title, icon: 'none' });
    if (!name.trim()) return reject('请填写食材名称');
    if (!suggestedEatDate) return reject('请选择提醒日期');
    const unchanged = purchaseDate === this.originalPurchase && suggestedEatDate === this.originalDate;
    if (suggestedEatDate < purchaseDate && !unchanged) return reject('提醒日不能早于购买日');
    if (/^\s*-/.test(quantity) || (parts(quantity) && !Number(parts(quantity)[1]))) return reject('数量应大于零');
    if (unitPrice && !this.data.total) return reject('请检查数量与单价，单价最多两位小数');
    this.setData({ saving: true });
    const data = {
      name: name.trim(), quantity: quantity.trim(), stickerKey, purchaseDate, location,
      unitPrice: unitPrice ? Number(unitPrice) : null, automatic, suggestedEatDate,
      packageDate: packageDate || null, updatedAt: db.serverDate()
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
