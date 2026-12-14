const { sticker } = require('../../utils/stickers');
const { db, COLLECTIONS } = require('../../utils/db');

function defaultEatDate() {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

Page({
  data: {
    suggestedEatDate: defaultEatDate(),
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
        photo: path,
        items: items.map((item, index) => ({ ...item, rowId: index, sticker: sticker(item.name) }))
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
    items[index] = { ...items[index], name: e.detail.value, sticker: sticker(e.detail.value) };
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

  onDateChange(e) {
    this.setData({ suggestedEatDate: e.detail.value });
  },

  async onConfirm() {
    const items = this.data.items.filter((i) => i.name.trim());
    if (items.length === 0) {
      wx.showToast({ title: '没有可确认的食材', icon: 'none' });
      return;
    }
    this.setData({ confirming: true });
    try {
      await Promise.all(
        items.map((i) =>
          db.collection(COLLECTIONS.ingredients).add({
            data: {
              name: i.name.trim(),
              quantity: i.quantity.trim(),
              suggestedEatDate: this.data.suggestedEatDate,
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
