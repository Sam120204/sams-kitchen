const { db, COLLECTIONS } = require('../../utils/db');

Page({
  data: {
    id: '',
    title: '',
    tagsText: '',
    ingredients: [{ name: '', quantity: '' }],
    seasonings: '',
    steps: '',
    notes: '',
    refLink: '',
    saving: false
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ id: options.id });
      wx.setNavigationBarTitle({ title: '编辑菜谱' });
      this.loadRecipe(options.id);
    } else {
      wx.setNavigationBarTitle({ title: '添加菜谱' });
    }
  },

  async loadRecipe(id) {
    try {
      const res = await db.collection(COLLECTIONS.recipes).doc(id).get();
      const item = res.data[0] || {};
      this.setData({
        title: item.title || '',
        tagsText: (item.tags || []).join('、'),
        ingredients: item.ingredients && item.ingredients.length
          ? item.ingredients
          : [{ name: '', quantity: '' }],
        seasonings: item.seasonings || '',
        steps: item.steps || '',
        notes: item.notes || '',
        refLink: item.refLink || ''
      });
    } catch (err) {
      wx.showToast({ title: '菜谱加载失败', icon: 'none' });
    }
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  onTagsInput(e) {
    this.setData({ tagsText: e.detail.value });
  },

  onIngredientNameInput(e) {
    const index = Number(e.currentTarget.dataset.index);
    const ingredients = this.data.ingredients.slice();
    ingredients[index] = { ...ingredients[index], name: e.detail.value };
    this.setData({ ingredients });
  },

  onIngredientQtyInput(e) {
    const index = Number(e.currentTarget.dataset.index);
    const ingredients = this.data.ingredients.slice();
    ingredients[index] = { ...ingredients[index], quantity: e.detail.value };
    this.setData({ ingredients });
  },

  onAddIngredient() {
    this.setData({ ingredients: [...this.data.ingredients, { name: '', quantity: '' }] });
  },

  onRemoveIngredient(e) {
    const index = Number(e.currentTarget.dataset.index);
    const ingredients = this.data.ingredients.slice();
    ingredients.splice(index, 1);
    if (ingredients.length === 0) ingredients.push({ name: '', quantity: '' });
    this.setData({ ingredients });
  },

  onSeasoningsInput(e) {
    this.setData({ seasonings: e.detail.value });
  },

  onStepsInput(e) {
    this.setData({ steps: e.detail.value });
  },

  onNotesInput(e) {
    this.setData({ notes: e.detail.value });
  },

  onRefLinkInput(e) {
    this.setData({ refLink: e.detail.value });
  },

  async onSave() {
    const { id, title, tagsText, ingredients, seasonings, steps, notes, refLink } = this.data;
    if (!title.trim()) {
      wx.showToast({ title: '请填写菜名', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    const data = {
      title: title.trim(),
      tags: tagsText.split(/[、,，\s]+/).map((t) => t.trim()).filter(Boolean),
      ingredients: ingredients
        .filter((i) => i.name.trim())
        .map((i) => ({ name: i.name.trim(), quantity: i.quantity.trim() })),
      seasonings: seasonings.trim(),
      steps: steps.trim(),
      notes: notes.trim(),
      refLink: refLink.trim(),
      updatedAt: db.serverDate()
    };
    try {
      if (id) {
        await db.collection(COLLECTIONS.recipes).doc(id).update({ data });
      } else {
        await db.collection(COLLECTIONS.recipes).add({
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
      title: '删除菜谱',
      content: '确定删除这道菜谱吗？',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await db.collection(COLLECTIONS.recipes).doc(id).remove();
          wx.navigateBack();
        } catch (err) {
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
