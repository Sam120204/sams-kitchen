const { sticker } = require('../../utils/stickers');
const { db, COLLECTIONS } = require('../../utils/db');
const { todayStr } = require('../../utils/date');
const { parseReceipt, receiptName } = require('../../utils/receipt');
const { estimate, defaultLocation, locations } = require('../../utils/storage');

function describe(item) {
  const location = item.location || defaultLocation(item.name);
  const purchaseDate = item.purchaseDate || todayStr();
  return { ...item, quantity: String(item.quantity || ''), location, purchaseDate,
    locationIndex: locations.indexOf(location), sticker: sticker(item.name), date: estimate(item.name, location, purchaseDate) };
}

Page({
  data: {
    suggestedEatDate: '', today: todayStr(),
    photo: '', receiptText: '', message: '', locations, purchaseDate: todayStr(),
    items: [],
    recognizing: false,
    confirming: false
  },

  onTextInput(e) {
    this.setData({ receiptText: e.detail.value, message: '' });
  },

  parseReceipt() {
    const items = parseReceipt(this.data.receiptText);
    if (!items.length) return this.setData({ message: '没匹配到商品，请检查英文品名，或手动添加。' });
    this.review(items);
  },

  review(items) {
    this.setData({
      message: '', suggestedEatDate: '',
      items: items.map((item, rowId) => describe({ ...item, rowId, purchaseDate: this.data.purchaseDate }))
    });
  },

  backToInput() {
    this.setData({ items: [], photo: '', message: '' });
  },

  onPick() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        wx.showModal({
          title: '使用云端图片识别？',
          content: '照片将上传到云存储并交给视觉模型处理。请先遮住会员号和支付信息。也可以取消后粘贴商品文字，在本机匹配。',
          confirmText: '上传识别',
          success: ({ confirm }) => {
            if (confirm) this.recognize(res.tempFiles[0].tempFilePath);
          }
        });
      }
    });
  },

  async recognize(path) {
    if (this.data.recognizing) return;
    this.setData({ recognizing: true, message: '' });
    let fileID;
    try {
      const upload = await wx.cloud.uploadFile({
        cloudPath: `ingredients/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`,
        filePath: path
      });
      fileID = upload.fileID;
      const res = await wx.cloud.callFunction({
        name: 'recognizeIngredients',
        data: { fileID: upload.fileID }
      });
      if (!res.result || res.result.error || !Array.isArray(res.result.items)) throw Error('recognition failed');
      const items = res.result.items.filter((item) => item && typeof item.name === 'string' && item.name.trim());
      if (!items.length) return this.setData({ message: '没识别到食材，请试试粘贴小票文字。' });
      this.setData({ photo: path });
      this.review(items.map(({ name, quantity }) => {
        const translated = /[一-龥]/.test(name) ? '' : receiptName(name);
        return { name: translated || name.trim(), quantity, source: translated ? name : '' };
      }));
    } catch (err) {
      this.setData({ message: '云端识别暂不可用，可粘贴英文小票或手动添加。' });
    } finally {
      this.setData({ recognizing: false });
      if (fileID) {
        try {
          const result = await wx.cloud.deleteFile({ fileList: [fileID] });
          if (!result.fileList[0] || result.fileList[0].status !== 0) throw Error('cleanup failed');
        } catch (err) {
          wx.showToast({ title: '云端照片未确认删除', icon: 'none' });
        }
      }
    }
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
