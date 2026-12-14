const cookbook = require('../../utils/cookbook');
const { sticker } = require('../../utils/stickers');

function noteFrom(text) {
  const match = text.match(/https?:\/\/(?:[\w-]+\.)*(?:xhslink\.com|xiaohongshu\.com|rednote\.com)\/[a-zA-Z0-9_/?&=%+#.-]+/i);
  return match ? match[0] : '';
}

Page({
  data: { recipe: null, note: '', draft: '', editing: false },

  onLoad(options) {
    const recipe = cookbook.find((r) => r._id === options.id);
    if (!recipe) return;
    this.storageKey = 'cookbook.note.' + recipe._id;
    const note = wx.getStorageSync(this.storageKey) || '';
    const foods = recipe.ingredients.map((i) => ({ ...i, quantity: i.quantity.replace(/^(\d+)/, '$1 '), sticker: sticker(i.name) }));
    const sources = (recipe.sources || []).map((url) => ({ url, site: url.split('/')[2].replace(/^www\./, '') }));
    this.setData({ recipe, note, foods, sources });
  },

  copy(e) {
    wx.setClipboardData({ data: e.currentTarget.dataset.link });
  },

  editNote() { this.setData({ editing: !this.data.editing, draft: this.data.note }); },
  onDraft(e) { this.setData({ draft: e.detail.value }); },

  saveNote() {
    const text = this.data.draft.trim();
    const note = noteFrom(text);
    if (text && !note) return wx.showToast({ title: '请粘贴小红书分享链接', icon: 'none' });
    try {
      wx.setStorageSync(this.storageKey, note);
      this.setData({ note, editing: false });
    } catch (err) {
      wx.showToast({ title: '本机保存失败', icon: 'none' });
    }
  }
});
