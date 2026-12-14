const { recipeCards, categories, filters } = require('../../utils/recipeList');
const { cachedRecipes, refreshRecipes } = require('../../utils/customRecipes');
const { writeCache } = require('../../utils/cache');
const { copyBrandCover, renderBrandCover, renderCover } = require('../../utils/shareCover');
const { todayStr } = require('../../utils/date');
const {
  recommend, asItem, cachedDinner, fetchDinner, saveDinner, shareDinner, sharedItems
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
  const plan = cachedDinner(todayStr());
  return {
    date: plan.date, dateLabel: dateLabel(plan.date), suggested: !!plan.suggested,
    menuItems: dishes(plan.items, recipeCards(cachedRecipes())), offline: false
  };
}

Page({
  ...filters,
  data: {
    ...initialState(), categories, category: '全部', query: '', recipes: [],
    picking: false, replacing: '', draft: [], invite: [], error: ''
  },

  onLoad(options) {
    this.inviteQuery = options;
    this.reconnect = (status) => {
      if (status.isConnected && this.data.offline) this.loadAll();
    };
    if (wx.onNetworkStatusChange) wx.onNetworkStatusChange(this.reconnect);
  },

  onReady() {
    this.createSelectorQuery().select('#shareCover').node((result) => {
      this.coverCanvas = result && result.node;
      if (!this.coverCanvas) return;
      this.brandTask = renderBrandCover(this.coverCanvas).catch(copyBrandCover).then((url) => {
        this.brandUrl = url;
        return url;
      });
      this.coverTask = this.brandTask;
      this.prepareCover();
    }).exec();
  },

  onUnload() {
    clearTimeout(this.coverTimer);
    this.coverCanvas = null;
    if (wx.offNetworkStatusChange) wx.offNetworkStatusChange(this.reconnect);
  },

  onShow() {
    const app = getApp();
    const query = app.dinnerInvite || this.inviteQuery;
    this.inviteQuery = null;
    app.dinnerInvite = null;
    const loading = this.loadAll();
    if (query && query.dishes) {
      const invite = sharedItems(query);
      if (invite.length) this.setData({ invite: dishes(invite, recipeCards([])), picking: false });
      else wx.showToast({ title: '这份菜单已过期或无效', icon: 'none' });
    }
    return loading;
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
    this.prepareCover();
  },

  async loadAll() {
    const date = todayStr();
    if (this.data.date !== date) {
      this.setData({ picking: false, invite: [], draft: [] });
      this.plan = null;
    }
    const request = this.request = (this.request || 0) + 1;
    this.catalog = recipeCards(cachedRecipes());
    if (!this.plan) this.showPlan(cachedDinner(date));
    const custom = refreshRecipes().then((rows) => {
      if (this.request !== request) return;
      this.catalog = recipeCards(rows);
      this.setData({ error: '', menuItems: dishes(this.plan.items, this.catalog) });
      this.prepareCover();
      if (this.data.picking) this.updatePicker();
    }).catch(() => {
      if (this.request === request) this.setData({ error: '自写菜谱暂未同步' });
    });
    if (!this.saving) {
      if (this.plan.pending) {
        await this.persist(this.plan);
      } else {
        const before = this.plan;
        try {
          const remote = await fetchDinner(date);
          if (request === this.request && this.plan === before) {
            writeCache('dinner', remote);
            this.showPlan(remote);
          }
        } catch (err) {
          if (request === this.request && this.plan === before) this.setData({ offline: true });
        }
      }
    }
    await custom;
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
    if (this.plan !== plan && this.plan.pending) return this.persist(this.plan);
  },

  choose(items) {
    if (this.data.date !== todayStr()) return this.loadAll();
    const clean = items.map(({ recipeId, title }) => ({ recipeId, title }));
    const plan = { date: this.data.date, items: clean, pending: true };
    if (!writeCache('dinner', plan)) wx.showToast({ title: '本机缓存不可用', icon: 'none' });
    this.showPlan(plan);
    return this.persist(plan);
  },

  shuffle() { return this.choose(recommend(this.data.date, this.data.menuItems)); },

  openPicker(e) {
    const replacing = e.currentTarget.dataset.id || '';
    this.setData({
      picking: true, replacing, draft: this.data.menuItems.slice(), category: '全部', query: ''
    });
    this.updatePicker();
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

  // Generate once per visible pairing, never on the critical startup path.
  // Invalidate immediately so fast swaps cannot share the previous plates.
  prepareCover() {
    if (!this.coverCanvas) return;
    const items = this.data.menuItems;
    const key = JSON.stringify([items.length, items.slice(0, 2).map((item) => [item.title, item.image])]);
    if (this.cover && this.cover.key === key) return;
    clearTimeout(this.coverTimer);
    const cover = this.cover = { key };
    this.coverTimer = setTimeout(() => this.exportCover(cover, items), 180);
  },

  exportCover(cover, items) {
    if (!cover.task) {
      // Serialize exports so two renders cannot paint the same canvas at once.
      const previous = this.coverTask || Promise.resolve();
      cover.task = previous.then(() => {
        if (cover !== this.cover || !this.coverCanvas) return this.brandUrl;
        return renderCover(this.coverCanvas, items);
      }).catch(() => this.brandUrl).then((url) => {
        cover.url = url;
        return url;
      });
      this.coverTask = cover.task;
    }
    return cover.task;
  },

  onShareAppMessage(event) {
    const dinner = event && event.from === 'button';
    const { date, menuItems } = this.data;
    const message = dinner ? shareDinner(date, menuItems) :
      { title: 'Sam 小厨房 · 今晚吃什么？', path: '/pages/menu/index' };
    const cover = dinner && this.cover;
    const url = (cover && cover.url) || this.brandUrl;
    if (url) message.imageUrl = url;
    if (cover && cover.url) return message;
    if (cover) clearTimeout(this.coverTimer);
    const task = cover ? this.exportCover(cover, menuItems) : this.brandTask;
    if (!task) {
      const fallback = copyBrandCover();
      if (fallback) message.imageUrl = fallback;
    } else if (cover || !url) {
      const promise = task.then((imageUrl) => imageUrl ? { ...message, imageUrl } : message);
      return { ...message, promise };
    }
    return message;
  },

  acceptInvite() {
    const items = this.data.invite;
    this.dismissInvite();
    if (items.length) return this.choose(items);
  },

  dismissInvite() { this.setData({ invite: [] }); }
});
