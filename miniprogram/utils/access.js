// Access is never restored from local storage. The server also authorizes each operation.
let scope = '';
let pending;
let enrollment = '';
let hidden = false;
let checked = false;
let unavailable = false;
const syncDelay = 10000;

async function call(data) {
  const response = await wx.cloud.callFunction({ name: 'kitchen', data });
  if (!response.result) throw Error('UNAVAILABLE');
  return response.result;
}

function changeScope(next) {
  const changed = checked && next !== scope;
  scope = next;
  if (!scope) enrollment = '';
  checked = true;
  if (changed) {
    for (const page of getCurrentPages()) page.setData({ locked: true, member: false });
    wx.reLaunch({ url: '/pages/menu/index' });
  }
}

function suspend() {
  hidden = true;
  for (const page of getCurrentPages()) {
    if (page.data.member) page.setData({ locked: true });
  }
}

function resume() {
  hidden = false;
  return refresh();
}

function refresh() {
  if (pending) return pending;
  pending = call({ action: 'session' }).then((result) => {
    unavailable = typeof result.member !== 'boolean';
    if (unavailable && scope) return;
    enrollment = result.enrollment || '';
    changeScope(result.member === true && typeof result.scope === 'string' ? result.scope : '');
  }, () => {
    // A dropped connection is not a denial. Keep a member verified in this
    // session on their page, so returning from another app never loses a draft.
    unavailable = true;
    if (!scope) changeScope('');
  }).finally(() => { pending = null; });
  return pending;
}

function ready() {
  return pending || (checked ? Promise.resolve() : refresh());
}

async function request(data) {
  await ready();
  const caller = scope;
  if (!caller) throw Error('READ_ONLY');
  const result = await call(data);
  if (caller !== scope) throw Error('ACCESS_CHANGED');
  if (result.error === 'FORBIDDEN') changeScope('');
  if (result.error) throw Error(result.error);
  return result;
}

async function copyBinding() {
  try {
    const result = await call({ action: 'binding' });
    if (!result.binding) throw Error();
    wx.setClipboardData({ data: result.binding });
  } catch (err) {
    wx.showToast({ title: '暂时无法获取，请检查云函数', icon: 'none' });
  }
}

function stopSync(page) {
  clearTimeout(page.syncTimer);
  page.visit = (page.visit || 0) + 1;
  return page.visit;
}

function startSync(page, visit, sync) {
  const visible = () => !hidden && page.visit === visit && !!scope &&
    page.accessScope === scope && getCurrentPages().slice(-1)[0] === page;
  if (!visible()) return;
  page.syncTimer = setTimeout(async () => {
    if (!visible()) return;
    try {
      if (!page.data.saving && !page.data.loading) await sync.call(page);
    } catch (err) {
      // The next check retries without taking the user out of their current view.
    } finally {
      startSync(page, visit, sync);
    }
  }, syncDelay);
}

// Gate every route, including deep links that bypass the two tabs.
function kitchenPage(page, membersOnly = false) {
  const { onLoad, onShow, onSync, onHide, onUnload } = page;
  Page({
    ...page,
    data: { ...page.data, member: false, locked: false, checking: true },
    onLoad(options) {
      this.pageOptions = options;
    },
    async onShow() {
      const visit = stopSync(this);
      await ready();
      if (hidden || this.visit !== visit || (this.accessScope !== undefined && this.accessScope !== scope)) return;
      this.accessScope = scope;
      this.setData({ member: !!scope, checking: false, locked: false, unavailable, enrollment });
      if (membersOnly && !scope) return;
      if (!this.initialized) {
        this.initialized = true;
        if (onLoad) await onLoad.call(this, this.pageOptions || {});
      }
      try {
        if (this.visit === visit && onShow) return await onShow.call(this);
      } finally {
        if (onSync) startSync(this, visit, onSync);
      }
    },
    onHide() {
      stopSync(this);
      if (onHide) onHide.call(this);
    },
    onUnload() {
      stopSync(this);
      if (onUnload) onUnload.call(this);
    },
    async checkAccess() {
      await refresh();
      if (!scope) {
        this.setData({ unavailable });
        wx.showToast({ title: unavailable ? '暂时无法连接厨房' : '当前为访客', icon: 'none' });
      }
    },
    copyBinding() {
      wx.showModal({
        title: '复制我的成员标识',
        content: '请私下发给厨房主人。对方确认后，重新验证身份即可共享厨房和热量记录。',
        confirmText: '复制',
        success: ({ confirm }) => { if (confirm) copyBinding(); }
      });
    }
  });
}

module.exports = { resume, suspend, refresh, ready, request, kitchenPage, scope: () => scope };
