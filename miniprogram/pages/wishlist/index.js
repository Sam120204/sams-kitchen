const { kitchenPage } = require('../../utils/access');
const { loadCachedRows } = require('../../utils/cache');
const { mealImage } = require('../../utils/recipeList');
const db = require('../../utils/db');

kitchenPage({
  data: {
    title: '',
    refLink: '',
    note: '',
    editingId: '',
    items: [],
    error: '',
    loading: true,
    saving: false
  },

  retry() {
    return this.loadItems();
  },

  onShow() {
    return this.loadItems();
  },

  onSync() {
    return this.loadItems(true);
  },

  onPullDownRefresh() {
    this.loadItems().then(() => wx.stopPullDownRefresh());
  },

  loadItems(quiet = false) {
    return loadCachedRows(this, 'wishlist',
      () => db.list('wishlist'),
      (rows) => ({ items: rows.map((item) => ({ ...item, image: mealImage(item.title) })) }),
      '心愿单加载失败', { quiet });
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  onLinkInput(e) {
    this.setData({ refLink: e.detail.value });
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value });
  },

  async onSave() {
    if (!this.data.member || this.data.saving) return;
    const { editingId, title, refLink, note } = this.data;
    if (!title.trim()) {
      wx.showToast({ title: '请填写菜名', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    const data = {
      title: title.trim(),
      refLink: refLink.trim(),
      note: note.trim()
    };
    try {
      if (editingId) {
        await db.update('wishlist', editingId, data);
      } else {
        await db.add('wishlist', data);
      }
      this.setData({ title: '', refLink: '', note: '', editingId: '' });
      await this.loadItems();
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  onEdit(e) {
    if (!this.data.member) return;
    const item = e.currentTarget.dataset.item;
    this.setData({
      editingId: item._id,
      title: item.title || '',
      refLink: item.refLink || '',
      note: item.note || ''
    });
    wx.pageScrollTo({ scrollTop: 0 });
  },

  onCancelEdit() {
    this.setData({ title: '', refLink: '', note: '', editingId: '' });
  },

  onDelete(e) {
    if (!this.data.member) return;
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除心愿单条目',
      content: '确定删除吗？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await db.remove('wishlist', id);
          if (this.data.editingId === id) this.onCancelEdit();
          await this.loadItems();
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
