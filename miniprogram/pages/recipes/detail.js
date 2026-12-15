const db = require('../../utils/db');
const { kitchenPage } = require('../../utils/access');
const cookbook = require('../../utils/cookbook');
const { sticker } = require('../../utils/stickers');

function noteFrom(text) {
  const match = text.match(/https?:\/\/(?:[\w-]+\.)*(?:xhslink\.com|xiaohongshu\.com|rednote\.com)\/[a-zA-Z0-9_/?&=%+#.-]+/i);
  return match ? match[0] : '';
}

kitchenPage({
  data: { recipe: null, note: '', draft: '', editing: false },

  onLoad(options) {
    const recipe = cookbook.find((r) => r._id === options.id);
    if (!recipe) return;
    const foods = recipe.ingredients.map((i) => ({ ...i, quantity: i.quantity.replace(/^(\d+)/, '$1 '), sticker: sticker(i.name) }));
    const sources = (recipe.sources || []).map((url) => ({ url, site: url.split('/')[2].replace(/^www\./, '') }));
    this.setData({ recipe, note: '', foods, sources });
  },

  onShow() { return this.loadNote(); },

  onSync() { return this.loadNote(true); },

  async loadNote(quiet = false) {
    if (!this.data.member || !this.data.recipe || this.data.editing) return;
    const id = this.data.recipe._id;
    const request = this.noteRequest = (this.noteRequest || 0) + 1;
    try {
      const saved = await db.get('recipe_notes', id);
      if (request !== this.noteRequest || this.data.editing) return;
      // Import legacy local notes only if no shared choice (including a clear) exists.
      let note = saved ? saved.note : '';
      if (!saved && !quiet) {
        note = noteFrom(wx.getStorageSync('cookbook.note.' + id) || '');
        if (note) await db.saveNote(id, note);
      }
      if (request === this.noteRequest && (note !== this.data.note || this.data.noteError)) {
        this.setData({ note, noteError: false });
      }
    } catch (err) {
      if (!quiet && request === this.noteRequest) this.setData({ noteError: true });
    }
  },

  copy(e) {
    wx.setClipboardData({ data: e.currentTarget.dataset.link });
  },

  copyTitle() {
    if (this.data.recipe) wx.setClipboardData({ data: this.data.recipe.title });
  },

  editNote() { this.setData({ editing: !this.data.editing, draft: this.data.note }); },
  onDraft(e) { this.setData({ draft: e.detail.value }); },

  async saveNote() {
    if (!this.data.member) return;
    const text = this.data.draft.trim();
    const note = noteFrom(text);
    if (text && !note) return wx.showToast({ title: '请粘贴小红书分享链接', icon: 'none' });
    this.noteRequest = (this.noteRequest || 0) + 1;
    try {
      await db.saveNote(this.data.recipe._id, note);
      this.setData({ note, editing: false, noteError: false });
    } catch (err) {
      wx.showToast({ title: '共享笔记保存失败', icon: 'none' });
    }
  }
});
