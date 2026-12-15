const { kitchenPage, refresh, request } = require('../../utils/access');
const { recipeCards, categories, filters } = require('../../utils/recipeList');
const { cachedRecipes, refreshRecipes } = require('../../utils/customRecipes');
const { writeCache } = require('../../utils/cache');
const { copyBrandCover, renderBrandCover } = require('../../utils/shareCover');
const { todayStr } = require('../../utils/date');
const {
  recommend, asItem, cachedDinner, fetchDinner, saveDinner
} = require('../../utils/dinner');

function dateLabel(date) {
  const d = new Date(date + 'T00:00:00');
  return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 · 星期' + '日一二三四五六'[d.getDay()];
}

function dishes(items, cards) {
  return items.map((item) => {
    const card = cards.find((r) => r._id === item.recipeId);
    if (!card) return { ...item, image: '/assets/plate.png', summary: '家常菜' };
    return { ...asItem(card), image: card.image, url: card.url, summary: card.summary };
  });
}

function initialState() {
  const date = todayStr();
  const plan = { date, items: recommend(date), suggested: true };
  return {
    date: plan.date, dateLabel: dateLabel(plan.date), suggested: !!plan.suggested,
    menuItems: dishes(plan.items, recipeCards([])), offline: false
  };
}

kitchenPage({
  ...filters,
  data: {
    ...initialState(), categories, category: '全部', query: '', recipes: [],
    picking: false, replacing: '', draft: [], error: ''
  },

  onLoad() {
    this.reconnect = (status) => {
      if (status.isConnected && this.data.offline) this.loadAll();
    };
    if (wx.onNetworkStatusChange) wx.onNetworkStatusChange(this.reconnect);
  },

  showAccess() {
    wx.showActionSheet({
      itemList: ['重新验证成员身份', '复制我的成员标识'],
      success: ({ tapIndex }) => tapIndex === 0 ? this.checkAccess() : this.copyBinding()
    });
  },

  bindPartner() {
    if (!this.data.member || !this.data.enrollment) return;
    if (this.data.enrollment === 'waiting') {
      return wx.showModal({
        title: '等待对方验证',
        content: '请对方在「成员入口」重新验证身份。若选错了人，可以撤回这次确认。',
        confirmText: '撤回确认',
        cancelText: '继续等待',
        success: ({ confirm }) => { if (confirm) this.approvePartner(''); }
      });
    }
    wx.showModal({
      title: '绑定另一半',
      editable: true,
      placeholderText: '粘贴对方从「成员入口」复制的标识',
      confirmText: '下一步',
      success: ({ confirm, content }) => {
        if (!confirm) return;
        const id = (content || '').trim();
        if (!/^[0-9a-f]{24}$/.test(id)) {
          return wx.showToast({ title: '请粘贴完整的成员标识', icon: 'none' });
        }
        wx.showModal({
          title: '确认共享厨房？',
          content: '请核对标识尾号「' + id.slice(-6) + '」。双方都能查看和修改所有记录，包括热量。绑定后只能由云端管理员更换成员。',
          confirmText: '确认共享',
          success: ({ confirm }) => { if (confirm) this.approvePartner(id); }
        });
      }
    });
  },

  async approvePartner(id) {
    try {
      await request({ action: 'approve', id });
      this.setData({ enrollment: id ? 'waiting' : 'open' });
      wx.showToast({ title: id ? '请对方重新验证身份' : '已撤回确认', icon: 'none' });
    } catch (err) {
      await refresh();
      await this.onShow();
      wx.showToast({ title: '请检查标识和绑定状态', icon: 'none' });
    }
  },

  prepareBrandCover() {
    if (!this.brandTask) {
      this.brandTask = new Promise((resolve) => {
        if (!this.createSelectorQuery) return resolve(undefined);
        this.createSelectorQuery().select('#shareCover').node((result) => resolve(result && result.node)).exec();
      }).then((canvas) => canvas ? renderBrandCover(canvas) : '').catch(() => '')
        .then((url) => {
          this.brandUrl = url || copyBrandCover();
          return this.brandUrl;
        });
    }
    return this.brandTask;
  },

  onUnload() {
    if (wx.offNetworkStatusChange) wx.offNetworkStatusChange(this.reconnect);
  },

  onShow() { return this.loadAll(); },

  onSync() {
    if (!this.data.picking && !this.saving) return this.loadAll();
  },

  onPullDownRefresh() {
    this.loadAll().finally(() => wx.stopPullDownRefresh());
  },

  retry() { return this.loadAll(); },

  showPlan(plan) {
    this.plan = plan;
    this.setData({
      date: plan.date, dateLabel: dateLabel(plan.date), suggested: !!plan.suggested,
      menuItems: dishes(plan.items, this.catalog), offline: false
    });
  },

  async loadAll() {
    const date = todayStr();
    if (this.data.date !== date) {
      this.setData({ picking: false, draft: [] });
      this.plan = null;
    }
    const request = this.request = (this.request || 0) + 1;
    if (!this.catalog) this.catalog = recipeCards(cachedRecipes());
    if (!this.plan) this.showPlan(cachedDinner(date));
    if (!this.saving) {
      if (this.plan.pending) {
        await this.persist(this.plan);
      } else {
        const before = this.plan;
        try {
          const remote = await fetchDinner(date);
          if (request === this.request && this.plan === before) {
            if (!!remote.suggested !== !!before.suggested || JSON.stringify(remote.items) !== JSON.stringify(before.items)) {
              writeCache('dinner', remote);
              this.showPlan(remote);
            } else if (this.data.offline) {
              this.setData({ offline: false });
            }
          }
        } catch (err) {
          if (request === this.request && this.plan === before) this.setData({ offline: true });
        }
      }
    }
    if (request !== this.request || !this.data.member) return;
    if (this.data.picking || this.plan.items.some((item) => !item.recipeId?.startsWith('builtin-'))) {
      await this.loadCatalog();
    }
  },

  loadCatalog() {
    if (!this.catalogTask) {
      this.catalogTask = refreshRecipes().then((rows) => {
        this.catalog = recipeCards(rows);
        this.setData({ error: '', menuItems: dishes(this.plan.items, this.catalog) });
        if (this.data.picking) this.updatePicker();
      }).catch(() => {
        this.setData({ error: '自写菜谱暂未同步' });
      }).finally(() => { this.catalogTask = null; });
    }
    return this.catalogTask;
  },

  // Coalesce taps while a write is in flight. An older completion must not
  // replace a newer choice, even after switching tabs or crossing midnight.
  async persist(plan) {
    if (this.saving) return;
    this.saving = true;
    try {
      await saveDinner(plan.date, plan.items);
      if (this.plan === plan) {
        plan.pending = false;
        writeCache('dinner', plan);
        this.setData({ offline: false });
      }
    } catch (err) {
      if (this.plan === plan) this.setData({ offline: true });
    } finally {
      this.saving = false;
    }
    if (this.plan !== plan && this.plan?.pending) return this.persist(this.plan);
  },

  choose(items) {
    if (!this.data.member) return;
    if (this.data.date !== todayStr()) return this.loadAll();
    const clean = items.map(({ recipeId, title }) => ({ recipeId, title }));
    const plan = { date: this.data.date, items: clean, pending: true };
    if (!writeCache('dinner', plan)) wx.showToast({ title: '本机缓存不可用', icon: 'none' });
    this.showPlan(plan);
    return this.persist(plan);
  },

  shuffle() { return this.choose(recommend(this.data.date, this.data.menuItems)); },

  openPicker(e) {
    if (!this.data.member) return;
    const replacing = e.currentTarget.dataset.id || '';
    this.setData({
      picking: true, replacing, draft: this.data.menuItems.slice(), category: '全部', query: ''
    });
    this.updatePicker();
    return this.loadCatalog();
  },

  hold() {},

  closePicker() { this.setData({ picking: false, replacing: '', draft: [], recipes: [] }); },

  updatePicker() {
    const selected = new Set(this.data.draft.map((item) => item.recipeId));
    this.cards = this.catalog.map((r) => ({ ...r, selected: selected.has(r._id) }));
    this.filter();
  },

  onToggle(e) {
    const id = e.currentTarget.dataset.id;
    const recipe = this.cards.find((r) => r._id === id);
    const { replacing, draft } = this.data;
    if (replacing) {
      if (!recipe || recipe.selected) return;
      const items = draft.map((item) => item.recipeId === replacing ? asItem(recipe) : item);
      this.closePicker();
      return this.choose(items);
    }
    const next = draft.filter((r) => r.recipeId !== id);
    if (next.length === draft.length && recipe) next.push(asItem(recipe));
    this.setData({ draft: next });
    this.updatePicker();
  },

  finishPicker() {
    if (!this.data.draft.length) return;
    const items = this.data.draft;
    this.closePicker();
    return this.choose(items);
  },

  // Sharing opens the kitchen. Only a verified member can load today's real meal.
  onShareAppMessage(event) {
    const title = event && event.from === 'button' ? '今晚一起吃饭吧 🍚' : 'Sam 小厨房 · 今晚吃什么？';
    const message = { title, path: '/pages/menu/index', imageUrl: this.brandUrl || '/assets/kitchen-share.png' };
    if (this.brandUrl) return message;
    return { ...message, promise: this.prepareBrandCover()
      .then((imageUrl) => ({ ...message, imageUrl: imageUrl || message.imageUrl })) };
  }
});
