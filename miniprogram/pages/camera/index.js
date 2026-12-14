const { sticker } = require('../../utils/stickers');
const { db, COLLECTIONS } = require('../../utils/db');

const { todayStr } = require('../../utils/date');
const { estimate, defaultLocation } = require('../../utils/storage');

function describe(item) {
  const location = defaultLocation(item.name);
  const purchaseDate = todayStr();
  return { ...item, quantity: String(item.quantity || ''), location, purchaseDate,
    sticker: sticker(item.name), date: estimate(item.name, location, purchaseDate) };
}

Page({
  data: {
    suggestedEatDate: '', today: todayStr(),
    photo: '',
    items: [],
    recognizing: false,
    confirming: false
  },

  onPick() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        const path = res.tempFiles[0].tempFilePath;
        this.recognize(path);
      }
    });
  },

  async recognize(path) {
    this.setData({ recognizing: true });
    try {
      const upload = await wx.cloud.uploadFile({
        cloudPath: `ingredients/${Date.now()}.jpg`,
        filePath: path
      });
      const res = await wx.cloud.callFunction({
        name: 'recognizeIngredients',
        data: { fileID: upload.fileID }
      });
      const items = (res.result && res.result.items) || [];
      if (items.length === 0) {
        wx.showToast({ title: '没识别出食材，可手动添加', icon: 'none' });
      }
      this.setData({
        photo: path, suggestedEatDate: '',
        items: items.map((item, index) => describe({ ...item, rowId: index }))
      });
    } catch (err) {
      wx.showToast({ title: '识别失败', icon: 'none' });
    } finally {
      this.setData({ recognizing: false });
    }
  },

  onNameInput(e) {
    const index = Number(e.currentTarget.dataset.index);
    const items = this.data.items.slice();
    items[index] = describe({ ...items[index], name: e.detail.value });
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
    const items = this.data.items.filter((i) => i.name.trim());
    if (items.length === 0) {
      wx.showToast({ title: '没有可确认的食材', icon: 'none' });
      return;
    }
    if (items.some((i) => !(i.custom || this.data.suggestedEatDate || i.date))) {
      return wx.showToast({ title: '请为每样食材设置提醒日期', icon: 'none' });
    }
    this.setData({ confirming: true });
    try {
      await Promise.all(
        items.map((i) =>
          db.collection(COLLECTIONS.ingredients).add({
            data: {
              name: i.name.trim(),
              quantity: i.quantity.trim(),
              suggestedEatDate: i.custom || this.data.suggestedEatDate || i.date,
              automatic: !(i.custom || this.data.suggestedEatDate),
              purchaseDate: i.purchaseDate, location: i.location,
              packageDate: null,
              createdAt: db.serverDate(),
              updatedAt: db.serverDate()
            }
          })
        )
      );
      wx.showToast({ title: '已加入库存', icon: 'success' });
      wx.switchTab({ url: '/pages/index/index' });
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    } finally {
      this.setData({ confirming: false });
    }
  }
});
