const { mealImage } = require('../../utils/recipeList');
const { db, COLLECTIONS } = require('../../utils/db');

Page({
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
    this.loadItems();
  },

  onPullDownRefresh() {
    this.loadItems().then(() => wx.stopPullDownRefresh());
  },

  async loadItems() {
    this.setData({ loading: true, error: '' });
    try {
      const res = await db
        .collection(COLLECTIONS.wishlist)
        .orderBy('createdAt', 'desc')
        .get();
      const items = res.data.map((item) => ({ ...item, image: mealImage(item.title) }));
      this.setData({ items, loading: false });
    } catch (err) {
      this.setData({ loading: false, error: '心愿单加载失败' });
    }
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
    const { editingId, title, refLink, note } = this.data;
    if (!title.trim()) {
      wx.showToast({ title: '请填写菜名', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    const data = {
      title: title.trim(),
      refLink: refLink.trim(),
      note: note.trim(),
      updatedAt: db.serverDate()
    };
    try {
      if (editingId) {
        await db.collection(COLLECTIONS.wishlist).doc(editingId).update({ data });
      } else {
        await db.collection(COLLECTIONS.wishlist).add({
          data: { ...data, createdAt: db.serverDate() }
        });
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
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除心愿单条目',
      content: '确定删除吗？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await db.collection(COLLECTIONS.wishlist).doc(id).remove();
          if (this.data.editingId === id) this.onCancelEdit();
          await this.loadItems();
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
