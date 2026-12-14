const { sticker } = require('../../utils/stickers');
const { db, COLLECTIONS } = require('../../utils/db');
const { todayStr } = require('../../utils/date');
const { parseReceipt } = require('../../utils/receipt');
const { available, scanReceipt } = require('../../utils/receiptOcr');
const { estimate, defaultLocation, locations } = require('../../utils/storage');

function describe(item) {
  const location = item.location || defaultLocation(item.name);
  const purchaseDate = item.purchaseDate || todayStr();
  return { ...item, quantity: String(item.quantity || ''), location, purchaseDate,
    locationIndex: locations.indexOf(location), sticker: sticker(item.name), date: estimate(item.name, location, purchaseDate) };
}

Page({
  data: {
    suggestedEatDate: '', today: '', purchaseDate: '', locations,
    photo: '', receiptText: '', message: '', items: [],
    canScan: true, textOpen: false, sourceOpen: false,
    recognizing: false, confirming: false
  },

  onLoad() {
    const today = todayStr();
    const canScan = available();
    this.setData({ today, purchaseDate: today, canScan, textOpen: !canScan });
  },

  onUnload() {
    this.unloaded = true;
    if (this.scan) this.scan.cancel();
  },

  toggleText() { this.setData({ textOpen: !this.data.textOpen }); },
  toggleSource() { this.setData({ sourceOpen: !this.data.sourceOpen }); },

  preview() {
    if (this.data.photo) wx.previewImage({ urls: [this.data.photo] });
  },

  onTextInput(e) {
    this.setData({ receiptText: e.detail.value, message: '' });
  },

  parseReceipt() {
    const items = parseReceipt(this.data.receiptText);
    if (!items.length) {
      return this.setData({ textOpen: true, message: '没匹配到食材，可修改下方文字或直接补录。' });
    }
    this.nextRow = items.length;
    this.setData({
      message: '', suggestedEatDate: '', sourceOpen: false,
      items: items.map((item, rowId) => describe({ ...item, rowId, purchaseDate: this.data.purchaseDate }))
    });
  },

  addRow() {
    if (this.data.confirming) return;
    const rowId = this.nextRow || 0;
    this.nextRow = rowId + 1;
    const item = describe({ name: '', quantity: '', rowId, purchaseDate: this.data.purchaseDate });
    this.setData({ items: [item, ...this.data.items], message: '', sourceOpen: !!this.data.receiptText });
  },

  backToInput() {
    this.setData({ items: [], textOpen: !!this.data.receiptText, message: '', suggestedEatDate: '' });
  },

  onPick(e) {
    if (this.data.recognizing || !this.data.canScan) return;
    const source = e.currentTarget.dataset.source;
    wx.chooseMedia({
      count: 1,
      sourceType: [source],
      mediaType: ['image'],
      sizeType: ['original'],
      success: ({ tempFiles }) => {
        if (!this.unloaded && tempFiles.length) this.recognize(tempFiles[0].tempFilePath);
      },
      fail: ({ errMsg }) => {
        if (!this.unloaded && !/cancel/i.test(errMsg)) {
          this.setData({ message: '无法打开相机或相册，请检查微信权限，或粘贴小票文字。', textOpen: true });
        }
      }
    });
  },

  async recognize(path) {
    if (this.scan || this.unloaded) return;
    this.setData({ recognizing: true, photo: path, message: '' });
    this.scan = scanReceipt(path);
    try {
      const receiptText = await this.scan.result;
      if (this.unloaded) return;
      this.setData({ receiptText });
      this.parseReceipt();
    } catch (err) {
      if (!this.unloaded) this.setData({ message: err.message, photo: '', textOpen: true });
    } finally {
      this.scan = null;
      if (!this.unloaded) this.setData({ recognizing: false });
    }
  },

  cancelScan() {
    if (this.scan) this.scan.cancel();
  },

  changePurchase(e) {
    const purchaseDate = e.detail.value;
    this.setData({ purchaseDate, items: this.data.items.map((item) => describe({ ...item, purchaseDate })) });
  },

  changeLocation(e) {
    const items = this.data.items.slice();
    const index = e.currentTarget.dataset.index;
    items[index] = describe({ ...items[index], location: locations[e.detail.value], locationChosen: true });
    this.setData({ items });
  },

  onNameInput(e) {
    const index = Number(e.currentTarget.dataset.index);
    const items = this.data.items.slice();
    const item = items[index];
    items[index] = describe({ ...item, name: e.detail.value, location: item.locationChosen ? item.location : '' });
    this.setData({ items });
  },

  onQtyInput(e) {
    const index = Number(e.currentTarget.dataset.index);
    const items = this.data.items.slice();
    items[index] = { ...items[index], quantity: e.detail.value };
    this.setData({ items });
  },

  onRemove(e) {
    const index = Number(e.currentTarget.dataset.index);
    const items = this.data.items.slice();
    items.splice(index, 1);
    if (!items.length) return this.backToInput();
    this.setData({ items });
  },

  setItemDate(e) {
    const items = this.data.items.slice();
    items[e.currentTarget.dataset.index].custom = e.detail.value;
    this.setData({ items });
  },

  resetDates() {
    this.setData({ suggestedEatDate: '', items: this.data.items.map((item) => ({ ...item, custom: '' })) });
  },

  onDateChange(e) {
    this.setData({ suggestedEatDate: e.detail.value, items: this.data.items.map((item) => ({ ...item, custom: '' })) });
  },

  async onConfirm() {
    if (this.data.confirming) return;
    const { items, suggestedEatDate } = this.data;
    if (items.length === 0) {
      wx.showToast({ title: '没有可确认的食材', icon: 'none' });
      return;
    }
    if (items.some((i) => !i.name.trim())) {
      return wx.showToast({ title: '请填写名称或移除空白行', icon: 'none' });
    }
    if (items.some((i) => !(i.custom || suggestedEatDate || i.date))) {
      return wx.showToast({ title: '请为每样食材设置提醒日期', icon: 'none' });
    }
    if (items.some((i) => (i.custom || suggestedEatDate || i.date) < i.purchaseDate)) {
      return wx.showToast({ title: '提醒日不能早于购买日', icon: 'none' });
    }
    this.setData({ confirming: true });
    // Keep only unsuccessful rows on screen, so retrying won't re-add saved food.
    const failed = [];
    const batchSize = 5;
    for (let start = 0; start < items.length; start += batchSize) {
      const batch = items.slice(start, start + batchSize);
      const results = await Promise.all(batch.map(async (item) => {
        try {
          await db.collection(COLLECTIONS.ingredients).add({
            data: {
              name: item.name.trim(), quantity: item.quantity.trim(),
              suggestedEatDate: item.custom || suggestedEatDate || item.date,
              automatic: !(item.custom || suggestedEatDate),
              purchaseDate: item.purchaseDate, location: item.location,
              packageDate: null, createdAt: db.serverDate(), updatedAt: db.serverDate()
            }
          });
          return null;
        } catch (err) {
          return item;
        }
      }));
      failed.push(...results.filter(Boolean));
    }
    if (failed.length) {
      this.setData({ confirming: false, items: failed });
      wx.showToast({ title: '剩余 ' + failed.length + ' 样未保存，请重试', icon: 'none' });
      return;
    }
    wx.showToast({ title: '已加入库存', icon: 'success' });
    this.setData({ receiptText: '', photo: '' });
    wx.switchTab({ url: '/pages/index/index', fail: () => this.setData({ confirming: false, items: [] }) });
  }
});
