const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cookbook = require('../miniprogram/utils/cookbook');
const catalog = require('../miniprogram/utils/foods');
const { sticker, foodKey } = require('../miniprogram/utils/stickers');
const { estimate, defaultLocation } = require('../miniprogram/utils/storage');
const { matchStock } = require('../miniprogram/utils/match');

test('every alias and recipe ingredient resolves to a packaged sticker', () => {
  const exists = (file) => fs.existsSync(path.join(__dirname, '../miniprogram', file));
  for (const [key, ...names] of Object.values(catalog).flat()) {
    assert.ok(exists('assets/food/' + key + '.png'), key);
    for (const name of names) {
      assert.equal(sticker(name), key, name);
      assert.equal(foodKey(name), key, name);
    }
  }
  assert.equal(cookbook.length, 34);
  assert.equal(new Set(cookbook.map((r) => r._id)).size, cookbook.length);
  assert.equal(new Set(cookbook.map((r) => r.image)).size, cookbook.length);
  const byKey = (key) => cookbook.find((r) => r.key === key);
  assert.ok(byKey('pepper').ingredients.some((i) => i.name === '白木耳'));
  assert.equal(byKey('hock').ingredients[0].name, '猪肘');
  assert.equal(byKey('gamjatang').ingredients[0].name, '猪脊骨');
  for (const r of cookbook) {
    assert.ok(exists(r.image) && r.time && r.prep && r.steps.length >= 3, r.title);
    for (const item of r.ingredients) assert.ok(foodKey(item.name) && item.quantity, item.name);
    if (['高压锅', '空气炸锅'].includes(r.method)) assert.ok(r.sources.length, r.title);
    if (r.method === '高压锅') assert.match(r.steps.join(''), /自然泄压/);
    if (r.method === '空气炸锅') {
      assert.match(r.time, /°F/);
      assert.match(r.steps.join(''), /165°F/);
    }
  }
});

test('exact food aliases match without counting sauces, other cuts or soups', () => {
  const items = (names) => names.map((name) => ({ name }));
  const recipe = { ingredients: items(['番茄', '高丽菜', '鸡腿肉', '牛奶', '红豆']) };
  assert.deepEqual(matchStock(recipe, items(['番茄酱', '卷心菜', '鸡腿', '燕麦奶', '红豆汤'])),
    ['番茄', '鸡腿肉', '牛奶', '红豆']);
  assert.deepEqual(matchStock(recipe, items(['西红柿', '包菜', '去骨鸡腿', '鲜奶', '赤小豆'])), []);
});

test('reminders use local calendar days and only supported storage conditions', () => {
  assert.equal(estimate('排骨', '冷藏', '2024-02-27'), '2024-03-01');
  assert.equal(estimate('鸡翅', '冷藏', '2026-12-31'), '2027-01-01');
  assert.equal(estimate('鸡翅', '常温', '2026-12-31'), '');
  assert.equal(estimate('鸡翅', '冷冻', '2026-01-01'), '2026-09-28');
  assert.equal(estimate('奶油奶酪', '冷藏', '2026-12-14'), '2026-12-28');
  assert.equal(estimate('绿豆汤', '常温', '2026-12-14'), '');
  assert.equal(defaultLocation('绿豆'), '常温');
  assert.equal(defaultLocation('冰块'), '冷冻');
  assert.equal(defaultLocation('猪脊骨'), '冷藏');
});

const { handle } = require('../cloudfunctions/kitchen/service');
const access = require('../miniprogram/utils/access');
const client = require('../miniprogram/utils/db');
const identity = { APPID: 'app', OPENID: 'one' };
const home = { _id: 'household', active: true, appId: 'app', openids: ['one', 'two'] };
const rows = { members: [home], recipe_notes: [], wishlist: [], calorie_logs: [], menu: [], recipes: [], shopping_list: [], ingredients: [] };
const storage = new Map();
let offline = false;
function queryCollection(name, result = rows[name]) {
  let docId;
  return {
    orderBy() { return this; },
    where(query) {
      return queryCollection(name, result.filter((row) => Object.keys(query).every((key) =>
        typeof query[key] === 'function' ? query[key](row[key]) : row[key] === query[key])));
    },
    skip(n) { return queryCollection(name, result.slice(n)); },
    limit(n) { return queryCollection(name, result.slice(0, n)); },
    doc(id) { docId = id; return this; },
    async set({ data }) {
      const index = rows[name].findIndex((r) => r._id === docId);
      rows[name][index < 0 ? rows[name].length : index] = { ...data, _id: docId };
    },
    async remove() {
      rows[name] = rows[name].filter((r) => !result.includes(r));
      return { stats: { removed: result.length } };
    },
    async get() {
      if (offline) throw Error('offline');
      return { data: result };
    },
    async update({ data }) { result.forEach((r) => Object.assign(r, data)); return { stats: { updated: result.length } }; },
    async add({ data }) { rows[name].push({ ...data, _id: name + '-' + rows[name].length }); }
  };
}

const db = {
  command: {
    in: (ids) => (value) => ids.includes(value),
    gte: (start) => ({ and: (end) => (value) => value >= start && value <= end }),
    lte: (end) => end
  },
  serverDate: () => new Date(),
  collection: queryCollection
};
global.wx = {
  cloud: { async callFunction({ name, data }) {
    assert.equal(name, 'kitchen');
    return { result: await handle(db, identity, data) };
  } },
  reLaunch() {}, setNavigationBarTitle() {}, navigateBack() {}, showToast() {},
  getStorageSync: (key) => storage.get(key),
  setStorageSync: (key, value) => storage.set(key, value)
};
global.getCurrentPages = () => [];
test.before(() => access.refresh());
function page(route) {
  let result;
  global.Page = (config) => {
    result = { ...config, setData(data) { Object.assign(this.data, data); } };
  };
  const modulePath = require.resolve('../miniprogram/pages/' + route);
  delete require.cache[modulePath];
  require(modulePath);
  return result;
}
const event = (dataset) => ({ currentTarget: { dataset } });

test('fruit and eggs are easy to pick, with separate stickers and chilled reminders', () => {
  const picker = page('ingredient/pick');
  const { searchFoods } = require('../miniprogram/utils/stickers');
  const fruits = searchFoods('水果', '');
  assert.ok(picker.data.categories.includes('水果'));
  assert.deepEqual(fruits.slice(0, 6).map((f) => f.name), ['苹果', '葡萄', '橘子', '水晶梨', '香蕉', '西瓜']);
  assert.equal(searchFoods('肉蛋奶', '')[0].name, '鸡蛋');
  for (const { name } of fruits) assert.ok(estimate(name, '冷藏', '2026-12-14'), name);
  assert.notEqual(sticker('橘子'), sticker('橙子'));
  assert.notEqual(sticker('水晶梨'), sticker('梨'));
  assert.equal(searchFoods('蔬菜', '车厘子')[0].name, '樱桃');
  assert.equal(estimate('砂糖橘', '冷藏', '2026-12-24'), '2027-01-03');
  assert.equal(estimate('水晶梨', '冷藏', '2026-12-24'), '2026-12-27');
  assert.equal(estimate('土鸡蛋', '冷藏', '2026-12-24'), '2027-01-14');
});

test('fridge shelves swipe across cloud batches and clamp after filtering or removal', async () => {
  storage.clear();
  rows.ingredients = Array.from({ length: 23 }, (_, i) => ({
    _openid: 'one', _id: String(i), name: i ? '苹果' : '鸡蛋', suggestedEatDate: i < 2 ? todayStr() : ''
  }));
  const fridge = page('index/index');
  await fridge.loadIngredients();
  const state = fridge.data;
  assert.deepEqual(state.shelfPages.map((s) => s.items.length), [9, 9, 5]);
  assert.deepEqual(state.shelfPages.flatMap((s) => s.items.map((r) => r._id)), rows.ingredients.map((r) => r._id));
  fridge.onShelfChange({ detail: { source: 'touch', current: 1 } });
  assert.equal(state.shelfIndex, 1);
  fridge.turnShelf(event({ step: '1' }));
  fridge.turnShelf(event({ step: '1' }));
  assert.equal(state.shelfIndex, 2);
  fridge.toggleView();
  assert.equal(state.listItems.length, 23);
  fridge.toggleView();
  assert.equal(state.shelfIndex, 2);
  rows.ingredients = rows.ingredients.slice(0, 18);
  const refresh = fridge.loadIngredients();
  assert.equal(state.shelfIndex, 2);
  await refresh;
  assert.equal(state.shelfIndex, 1);
  fridge.selectGroup({ detail: { value: '1' } });
  fridge.onShelfChange({ detail: { current: 1, source: '' } });
  assert.equal(state.shelfIndex, 0);
  assert.equal(state.shelfPages[0].items.length, 2);
  fridge.selectGroup({ detail: { value: '2' } });
  assert.deepEqual(state.shelfPages, []);
  fridge.selectGroup({ detail: { value: '0' } });
  assert.equal(state.shelfPages.length, 2);
  rows.ingredients = [];
  storage.clear();
});

test('legacy dates survive edits and sticker swaps, prices scale with quantity', async () => {
  const old = { _openid: 'one', _id: 'legacy', name: '排骨', quantity: '3 包', suggestedEatDate: '2026-01-06',
    createdAt: new Date(2026, 0, 1) };
  rows.ingredients = [old];
  const editor = page('ingredient/edit');
  editor.onLoad({ id: old._id });
  await editor.onShow();
  editor.refresh({ stickerKey: 'tomato', unitPrice: '2.10' });
  editor.changeAmount(event({ delta: -1 }));
  assert.equal(editor.data.total, '4.20');
  assert.equal(editor.data.estimateDate, '2026-01-04');
  await editor.onSave();
  assert.equal(old.suggestedEatDate, '2026-01-06');
  assert.equal(old.stickerKey, 'tomato');
  assert.equal(old.quantity, '2 包');
  editor.useEstimate();
  assert.equal(editor.data.suggestedEatDate, '2026-01-04');
  editor.chooseLocation(event({ location: '常温' }));
  assert.equal(editor.data.suggestedEatDate, '');
});

const { recommend, cachedDinner, getMenuItems } = require('../miniprogram/utils/dinner');
const { categories, recipeCards } = require('../miniprogram/utils/recipeList');
const { todayStr } = require('../miniprogram/utils/date');
const { loadCachedRows } = require('../miniprogram/utils/cache');
const day = todayStr();
const app = {};
global.getApp = () => app;

test('dinner is the start page, populated instantly without a pantry comparison', async () => {
  const config = require('../miniprogram/app.json');
  assert.equal(config.pages[0], 'pages/menu/index');
  assert.equal(config.tabBar.list[0].pagePath, config.pages[0]);
  const wxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/menu/index.wxml'), 'utf8');
  assert.match(wxml, /紫米饭/);
  assert.doesNotMatch(wxml, /缺|对照冰箱|还需要|正在加载|午餐/);
  assert.equal(categories.at(-1), '自写');
  const custom = { _id: 'x', title: '我的菜' };
  assert.equal(recipeCards([custom]).at(-1)._id, custom._id);
  for (const key of ['wings', 'cola']) {
    const dish = cookbook.find((r) => r.key === key);
    assert.doesNotMatch(JSON.stringify(dish), /干辣椒/);
    assert.match(dish.title, /^可乐/);
  }
  storage.clear();
  rows.menu = [];
  const menu = page('menu/index');
  assert.equal(menu.data.menuItems.length, 2);
  assert.equal(menu.data.recipes.length, 0);
  assert.equal(menu.data.picking, false);
  assert.equal(menu.data.suggested, true);
  const initial = menu.data.menuItems;
  await menu.onShow();
  assert.deepEqual(menu.data.menuItems, initial);
  assert.deepEqual(await getMenuItems(day), recommend(day));
  assert.equal(rows.menu.length, 0);
});

test('daily pairings rotate, avoid double soups and reserve slow mains for weekends', () => {
  const mains = new Set();
  for (let n = 0; n < 70; n++) {
    const date = new Date(Date.UTC(2026, 11, 14 + n)).toISOString().slice(0, 10);
    const items = recommend(date);
    assert.deepEqual(items, recommend(date));
    const changed = recommend(date, items);
    assert.ok(changed.every((r, i) => items[i].recipeId !== r.recipeId));
    const [main, side] = items.map((item) => cookbook.find((r) => r._id === item.recipeId));
    mains.add(main.key);
    assert.equal(side.category, '青菜');
    assert.ok(['猪肉', '牛肉', '鸡肉', '海鲜'].includes(main.category));
    if (n % 7 < 5) assert.ok(!['高压锅', '蒸锅'].includes(main.method));
    assert.ok(!(main.title.endsWith('汤') && side.title.endsWith('汤')));
    assert.ok(!(main.key === 'shrimp' && side.key === 'egg'));
  }
  assert.equal(mains.size, 20);
});

test('replace one, cancel a draft, choose freely and generate a deduplicated shopping list', async () => {
  storage.clear();
  rows.menu = [];
  rows.ingredients = Array.from({ length: 40 }, (_, i) => ({ _openid: 'one', name: '自定义' + i }));
  rows.ingredients.push({ _openid: 'one', name: '绿豆' });
  const menu = page('menu/index');
  await menu.onShow();
  const [main, side] = menu.data.menuItems;
  menu.openPicker(event({ id: main.recipeId }));
  await menu.onToggle(event({ id: 'builtin-mung' }));
  assert.deepEqual(menu.data.menuItems.map((i) => i.recipeId), ['builtin-mung', side.recipeId]);
  menu.openPicker(event({}));
  menu.onToggle(event({ id: 'builtin-mung' }));
  menu.closePicker();
  assert.equal(menu.data.menuItems[0].recipeId, 'builtin-mung');
  menu.openPicker(event({}));
  menu.onToggle(event({ id: side.recipeId }));
  menu.onSearch({ detail: { value: '红豆汤' } });
  assert.equal(menu.data.recipes[0].missingText, undefined);
  menu.onToggle(event({ id: 'builtin-red' }));
  await menu.finishPicker();
  assert.equal(rows.menu.length, 1);
  assert.equal(rows.menu[0].items.length, 2);
  assert.notEqual(rows.menu[0]._id, day);
  const cart = page('shopping/index');
  await cart.onShow();
  await cart.onGenerateFromMenu();
  await cart.onGenerateFromMenu();
  assert.deepEqual(rows.shopping_list.map((r) => r.name).sort(), ['冰糖', '红豆', '陈皮'].sort());
});

test('offline changes survive an authenticated page restart and sync on retry, last rapid change wins', async () => {
  storage.clear();
  rows.menu = [];
  const menu = page('menu/index');
  await menu.onShow();
  offline = true;
  try {
    await menu.shuffle();
    assert.equal(menu.data.offline, true);
    assert.equal(cachedDinner(day).pending, true);
    assert.equal(cachedDinner('2024-01-02').suggested, true);
    const restored = page('menu/index');
    assert.equal(restored.data.suggested, true);
    await restored.onShow();
    assert.deepEqual(restored.data.menuItems, menu.data.menuItems);
    offline = false;
    await restored.retry();
    assert.equal(cachedDinner(day).pending, false);
    const first = restored.shuffle();
    restored.shuffle();
    restored.shuffle();
    await first;
    assert.deepEqual(rows.menu[0].items, cachedDinner(day).items);
    assert.deepEqual(rows.menu[0].items.map((i) => i.title), restored.data.menuItems.map((i) => i.title));
  } finally { offline = false; }
});

test('legacy links cannot overwrite dinner or expose a private dish via forwarding', async () => {
  rows.menu = [];
  storage.clear();
  const menu = page('menu/index');
  menu.onLoad({ day, dishes: '["builtin-red"]' });
  await menu.onShow();
  assert.equal(rows.menu.length, 0);
  await menu.choose([{ recipeId: 'private-id', title: 'private-title' }]);
  for (const from of ['menu', 'button']) {
    const share = menu.onShareAppMessage({ from });
    assert.equal(share.path, '/pages/menu/index');
    assert.doesNotMatch(JSON.stringify(share), /private-/);
  }
});

test('cached lists paint immediately, ignore late reads and stay visible offline', async () => {
  const view = { data: {}, setData(patch) { Object.assign(this.data, patch); } };
  const load = (fn, date) => loadCachedRows(view, 'test', fn, (rows) => ({ rows }), '失败', { date });
  await load(async () => [1], day);
  let resolveSlow;
  const pending = load(() => new Promise((resolve) => { resolveSlow = resolve; }), day);
  assert.equal(view.data.loading, false);
  assert.deepEqual(view.data.rows, [1]);
  await load(async () => [2], day);
  resolveSlow([0]);
  await pending;
  assert.deepEqual(view.data.rows, [2]);
  const fail = async () => { throw Error('offline'); };
  await load(fail, day);
  assert.equal(view.data.stale, true);
  assert.deepEqual(view.data.rows, [2]);
  await load(fail, '2024-01-02');
  assert.equal(view.data.error, '失败');
});

test('shared note links are validated and isolated per dish', async () => {
  storage.clear();
  const detail = page('recipes/detail');
  detail.onLoad({ id: 'builtin-mung' });
  await detail.onShow();
  detail.onDraft({ detail: { value: 'https://xhslink.com.invalid/unsafe' } });
  await detail.saveNote();
  assert.equal(storage.size, 0);
  detail.onDraft({ detail: { value: '分享绿豆汤 http://xhslink.com/a/sample 来看看' } });
  await detail.saveNote();
  assert.equal(detail.data.note, 'http://xhslink.com/a/sample');
  const other = page('recipes/detail');
  other.onLoad({ id: 'builtin-red' });
  await other.onShow();
  assert.equal(other.data.note, '');
  const read = await handle(db, { ...identity, OPENID: 'two' },
    { action: 'get', table: 'recipe_notes', id: 'builtin-mung' });
  assert.equal(read.data[0].note, detail.data.note);
});

test('copying a recipe title puts only the dish name on the clipboard', async (t) => {
  let clipboard;
  const previous = wx.setClipboardData;
  wx.setClipboardData = ({ data }) => { clipboard = data; };
  t.after(() => { wx.setClipboardData = previous; });
  const detail = page('recipes/detail');
  detail.onLoad({ id: 'builtin-mung' });
  await detail.onShow();
  detail.copyTitle();
  assert.equal(clipboard, '绿豆汤');
});

test('initDb separates duplicate collections from connection failures', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../cloudfunctions/initDb/index.js'), 'utf8');
  const errors = {
    menu: { errCode: -1, errMsg: 'collection already exists' },
    recipes: { errCode: -1, errMsg: 'environment does not exist' },
    members: { errCode: -1, errMsg: 'permission denied' }
  };
  const cloud = {
    init() {},
    database: () => ({ async createCollection(name) { if (errors[name]) throw errors[name]; } })
  };
  const context = { require: () => cloud, process: { env: {} }, exports: {} };
  require('node:vm').runInNewContext(source, context);
  const { ok, results } = await context.exports.main();
  assert.equal(ok, false);
  assert.equal(results.ingredients, 'created');
  assert.equal(results.menu, 'exists');
  assert.equal(results.members, 'error: -1');
  assert.equal(results.recipes, 'error: -1');
  delete errors.recipes;
  delete errors.members;
  assert.equal((await context.exports.main()).ok, true);
});

test('generic forwarding keeps the dinner private, and a button share has a short invitation', async () => {
  const menu = page('menu/index');
  const canvas = {
    createImage: () => ({ set src(value) { this.path = value; this.onload(); } }),
    getContext: () => ({ drawImage(img) { assert.equal(img.path, '/assets/kitchen-share.png'); } })
  };
  let queries = 0;
  menu.createSelectorQuery = () => {
    queries++;
    return {
      select() { return this; },
      node(fn) { return { exec: () => fn({ node: canvas }) }; }
    };
  };
  wx.canvasToTempFilePath = ({ success }) => success({ tempFilePath: 'wxfile://brand.png' });
  await menu.onShow();
  assert.equal(queries, 0);
  const early = menu.onShareAppMessage({ from: 'menu' });
  assert.equal((await early.promise).imageUrl, 'wxfile://brand.png');
  const generic = menu.onShareAppMessage({ from: 'menu' });
  assert.equal(generic.imageUrl, 'wxfile://brand.png');
  menu.onUnload();
  delete wx.canvasToTempFilePath;
  assert.equal(generic.path, '/pages/menu/index');
  assert.equal(generic.title, 'Sam 小厨房 · 今晚吃什么？');
  const png = fs.readFileSync(path.join(__dirname, '../miniprogram/assets/kitchen-share.png'));
  assert.equal(png.readUInt32BE(16) * 4, png.readUInt32BE(20) * 5);
  const invite = menu.onShareAppMessage({ from: 'button' });
  assert.equal(invite.title, '今晚一起吃饭吧 🍚');
  assert.equal(invite.path, generic.path);
  assert.equal(invite.imageUrl, generic.imageUrl);
  assert.equal(queries, 1);
});

test('opening dinner only fetches custom recipes when needed', async (t) => {
  storage.clear();
  const previous = rows.menu;
  rows.menu = [];
  t.after(() => { rows.menu = previous; storage.clear(); });
  const cloud = wx.cloud.callFunction;
  let reads = 0;
  t.mock.method(wx.cloud, 'callFunction', async (args) => {
    if (args.data.table === 'recipes') reads++;
    return cloud(args);
  });
  const menu = page('menu/index');
  await menu.onShow();
  assert.equal(reads, 0);
  const loading = menu.openPicker(event({}));
  assert.equal(menu.data.picking, true);
  assert.ok(menu.data.recipes.length > 0);
  await loading;
  assert.equal(reads, 1);
});

const { periodFor, moveDate, summarize } = require('../miniprogram/utils/calorieTrend');

test('purple rice resolves separately from plain rice and uses cooked-rice storage', () => {
  assert.equal(sticker('紫米饭'), 'purple-rice');
  assert.equal(sticker('白米饭'), 'rice');
  assert.equal(estimate('紫米饭', '冷藏', '2026-12-14'), '2026-12-15');
});

test('periods handle leap days, calendar weeks, year boundaries and short months', () => {
  assert.equal(periodFor('2025-01-01', 0).start, '2024-12-30');
  assert.equal(periodFor('2025-01-01', 0).end, '2025-01-05');
  assert.equal(periodFor('2024-02-01', 1).end, '2024-02-29');
  assert.equal(periodFor('2026-01-15', 2).start, '2025-11-01');
  assert.equal(periodFor('2026-01-15', 3).start, '2025-08-01');
  assert.equal(periodFor('2026-01-15', 4).start, '2025-02-01');
  assert.equal(moveDate('2024-03-31', 1, -1), '2024-02-29');
  assert.equal(moveDate('2024-02-29', 4, 1), '2025-02-28');
});

test('trend sums multiple meals, distinguishes missing calories and groups months', () => {
  const records = [
    { date: '2025-10-31', calories: 999 }, { date: '2025-11-15', calories: '400' },
    { date: '2025-11-15', calories: 300 }, { date: '2026-01-04', calories: 0 },
    { date: '2026-01-05', calories: 800 }, { date: '2026-02-01', calories: 100 }
  ];
  const result = summarize(records, '2026-01-06', 2);
  assert.equal(result.average, 750);
  assert.equal(result.days, 2);
  assert.equal(result.total, 1500);
  assert.equal(result.entries.length, 3);
  assert.deepEqual(result.bars.map((b) => b.value), [700, 0, 800]);
  assert.equal(result.bars[2].date, '2026-01-05');
  assert.equal(summarize([], '2024-02-29', 1).bars.length, 29);
  assert.equal(summarize([], '2026-01-01', 4).average, 0);
});

test('history paginates, drills into a month and day, and updates after an edit', async () => {
  storage.clear();
  rows.calorie_logs = Array.from({ length: 54 }, (_, i) => ({
    _openid: 'one', _id: 'cal-' + i, date: i === 53 ? '2024-01-03' : '2024-02-29', calories: 10, food: '紫米饭', meal: '晚餐'
  }));
  const calories = page('calories/index');
  await calories.onShow();
  await calories.selectDate('2024-02-29', 4);
  assert.equal(calories.data.trend.total, 540);
  assert.equal(calories.data.trend.totalLabel, '540');
  assert.equal(calories.data.total, 530);
  await calories.onBar(event({ index: 10 }));
  assert.equal(calories.data.rangeIndex, 1);
  assert.equal(calories.data.date, '2024-01-03');
  assert.equal(calories.data.total, 10);
  await calories.onBar(event({ index: 1 }));
  assert.equal(calories.data.total, 0);
  await calories.onRecord(event({ date: '2024-01-03' }));
  calories.setData({ editingId: 'cal-53', food: '紫米饭', calories: '205' });
  await calories.onSave();
  assert.equal(calories.data.trend.total, 205);
  offline = true;
  try {
    await calories.retry();
    assert.equal(calories.data.stale, true);
    assert.equal(calories.data.total, 205);
  } finally { offline = false; }
});

test('English grocery lines preserve explicit weights and counts without payment or tax rows', () => {
  const { parseReceipt } = require('../miniprogram/utils/receipt');
  const result = parseReceipt([
    '4023 GRAPES GREEN 1.87 LB @ $2.49/LB',
    '4011 BANANAS', '0.850 kg @ 1.29/kg   1.10',
    'LG EGGS 12 CT 4.99', 'PORK BACK RIBS 7.99',
    'CHKN THIGHS 1.25KG', 'OAT MILK 2x1L',
    'BABY BOK CHOY 2 @ $1.45', 'APPLE JUICE $3.49',
    'APPLE COUPON -1.00', 'EGGPLANT 1.49 EA', 'UNKNOWN 1.00',
    'SUBTOTAL 22.00', 'HST 1.20', 'APPLE PAY', 'VISA 9876'
  ].join('\r\n'));
  assert.deepEqual(result.map((r) => [r.name, r.quantity]), [
    ['青提', '1.87 磅'], ['香蕉', '0.850 千克'], ['鸡蛋', '12 个'], ['排骨', ''],
    ['鸡腿肉', '1.25 千克'], ['燕麦奶', '2 份 × 1 升'], ['小白菜', '2 份'], ['果汁', ''], ['茄子', '']
  ]);
  assert.match(result[1].source, /0.850 kg/);
});

test('pasted receipt stays local, with editable dates and only confirmed inventory fields saved', async (t) => {
  const receipt = page('camera/index');
  rows.ingredients = [];
  t.after(() => { rows.ingredients = []; delete wx.switchTab; });
  wx.switchTab = () => {};
  receipt.onTextInput({ detail: { value: 'BANANAS 1 KG\nLG EGGS 12 CT\nPORK RIBS\nVISA 4321' } });
  receipt.parseReceipt();
  assert.equal(receipt.data.items.length, 3);
  assert.equal(receipt.data.items[1].sticker, 'eggs');
  receipt.changePurchase({ detail: { value: '2026-01-01' } });
  assert.equal(receipt.data.items[1].date, '2026-01-22');
  receipt.changeLocation({ ...event({ index: 2 }), detail: { value: 1 } });
  assert.equal(receipt.data.items[2].date, '2026-05-01');
  receipt.onRemove(event({ index: 0 }));
  receipt.onQtyInput({ ...event({ index: 1 }), detail: { value: '1 包' } });
  assert.equal(rows.ingredients.length, 0);
  const collection = db.collection;
  t.mock.method(db, 'collection', function (name) {
    const instance = collection(name);
    const add = instance.add;
    instance.add = async (options) => {
      if (options.data.name === '排骨') throw Error('offline');
      return add(options);
    };
    return instance;
  });
  await receipt.onConfirm();
  assert.deepEqual(receipt.data.items.map((i) => i.name), ['排骨']);
  db.collection.mock.restore();
  await receipt.onConfirm();
  assert.deepEqual(rows.ingredients.map((row) => row.name), ['鸡蛋', '排骨']);
  assert.equal(rows.ingredients[1].quantity, '1 包');
  assert.doesNotMatch(JSON.stringify(rows.ingredients), /EGGS|RIBS|VISA|source|receiptText/);
});

function mockVision(t, anchors, code = 0) {
  const saved = global.wx;
  const calls = [];
  const image = {
    width: 3024, height: 4032,
    set src(value) { calls.push(value); this.onload(); }
  };
  const session = {
    on(name, fn) { calls.push(name); this.handler = fn; },
    start(fn) { fn(code); },
    runOCR(frame) {
      calls.push(frame);
      if (anchors) this.handler(anchors);
    },
    stop() { calls.push('stop'); },
    destroy() { calls.push('destroy'); }
  };
  global.wx = {
    ...saved,
    cloud: { database: () => db, uploadFile: () => calls.push('upload'), callFunction: () => calls.push('cloud') },
    createOffscreenCanvas() {
      return {
        createImage: () => image,
        getContext: () => ({
          drawImage() {},
          getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h) })
        })
      };
    },
    createVKSession(options) { calls.push(options.track); return session; }
  };
  t.after(() => { global.wx = saved; });
  return { calls, session };
}

test('WeChat static OCR reads a bounded RGBA frame, reviews food and releases the session locally', async (t) => {
  const { calls } = mockVision(t, [{ text: 'CHKNTHIGHS0.86KG\nLG EGGS12CT\nAPPLE PAY\nHST 1.45' }]);
  const receipt = page('camera/index');
  receipt.onLoad();
  await receipt.onShow();
  assert.equal(receipt.data.canScan, true);
  await receipt.recognize('local.jpg');
  assert.deepEqual(calls.slice(0, 3), ['local.jpg', { OCR: { mode: 2 } }, 'updateAnchors']);
  const frame = calls[3];
  assert.ok(frame.width * frame.height <= 3000000);
  assert.equal(frame.frameBuffer.byteLength, frame.width * frame.height * 4);
  assert.ok(Math.abs(frame.width / frame.height - 0.75) < 0.001);
  assert.deepEqual(calls.slice(4), ['stop', 'destroy']);
  assert.equal(receipt.data.photo, 'local.jpg');
  assert.deepEqual(receipt.data.items.map((i) => [i.name, i.sticker, i.quantity]),
    [['鸡腿肉', 'thigh', '0.86 千克'], ['鸡蛋', 'eggs', '12 个']]);
  assert.equal(receipt.data.recognizing, false);
  receipt.addRow();
  assert.equal(receipt.data.items[0].name, '');
  receipt.onNameInput({ ...event({ index: 0 }), detail: { value: '水晶梨' } });
  assert.equal(receipt.data.items[0].sticker, 'crystal-pear');
  assert.equal(receipt.data.items[1].name, '鸡腿肉');
});

test('OCR keeps repeated purchases, groups positioned columns and avoids duplicate full text', () => {
  const { textFromAnchors } = require('../miniprogram/utils/receiptOcr');
  const box = (subtext, x, y) => ({
    subtext, text: 'EGGS 12 CT\nPORK RIBS',
    box: [{ x, y }, { x: x + 10, y }, { x: x + 10, y: y + 8 }, { x, y: y + 8 }]
  });
  assert.equal(textFromAnchors([box('PORK RIBS', 2, 21), box('12 CT', 50, 5), box('EGGS', 1, 6)]),
    'EGGS 12 CT\nPORK RIBS');
  assert.equal(textFromAnchors([{ text: 'MILK' }, { text: 'MILK' }]), 'MILK\nMILK');
  assert.equal(textFromAnchors([{ text: 'A\nB' }, { text: 'A\nB' }]), 'A\nB');
  assert.equal(textFromAnchors([]), '');
});

test('unsupported devices, denied permission and blank scans leave paste or manual entry available', async (t) => {
  const fallback = page('camera/index');
  fallback.onLoad();
  await fallback.onShow();
  assert.equal(fallback.data.canScan, false);
  assert.equal(fallback.data.textOpen, true);
  const { calls, session } = mockVision(t, [], 112);
  const receipt = page('camera/index');
  await receipt.recognize('blocked.jpg');
  assert.match(receipt.data.message, /隐私/);
  assert.equal(receipt.data.textOpen, true);
  assert.equal(calls.at(-1), 'destroy');
  session.start = (fn) => fn(0);
  await receipt.recognize('blank.jpg');
  assert.match(receipt.data.message, /没有读到文字/);
  assert.equal(receipt.data.recognizing, false);
  assert.deepEqual(calls.slice(-2), ['stop', 'destroy']);
  session.runOCR = () => session.handler([{ text: 'MYSTERY ITEM' }]);
  await receipt.recognize('unknown.jpg');
  assert.equal(receipt.data.receiptText, 'MYSTERY ITEM');
  assert.equal(receipt.data.textOpen, true);
  assert.equal(receipt.data.items.length, 0);
});

test('cancelling or leaving OCR discards late native callbacks and releases each session once', async (t) => {
  const { calls, session } = mockVision(t, null);
  const receipt = page('camera/index');
  const attempt = receipt.recognize('first.jpg');
  receipt.cancelScan();
  await attempt;
  assert.equal(receipt.data.recognizing, false);
  const next = receipt.recognize('second.jpg');
  receipt.onUnload();
  session.handler([{ text: 'EGGS' }]);
  await next;
  assert.equal(receipt.data.items.length, 0);
  assert.equal(calls.filter((c) => c === 'destroy').length, 2);
});

test('editor offers manual dates when unavailable and recovers the estimated date on request', async () => {
  const editor = page('ingredient/edit');
  editor.onLoad({ name: '牛奶' });
  await editor.onShow();
  assert.equal(editor.data.suggestedEatDate, '');
  assert.equal(editor.data.dayLabel, '+');
  editor.onPurchase({ detail: { value: '2026-01-01' } });
  editor.onSuggestedDateChange({ detail: { value: '2026-01-05' } });
  editor.onNameInput({ detail: { value: '水晶梨' } });
  assert.equal(editor.data.dayLabel, 5);
  editor.useEstimate();
  assert.equal(editor.data.suggestedEatDate, '2026-01-04');
  editor.toggleExtras();
  editor.onPriceInput({ detail: { value: '3.49' } });
  editor.toggleExtras();
  assert.equal(editor.data.total, '3.49');
});

test('both image sources use the WeChat picker and never fall back to a paid upload', async (t) => {
  const { calls } = mockVision(t, [{ text: 'EGGS 12 CT' }]);
  const receipt = page('camera/index');
  receipt.onLoad();
  await receipt.onShow();
  for (const source of ['album', 'camera']) {
    wx.chooseMedia = (options) => {
      assert.deepEqual(options.sourceType, [source]);
      assert.deepEqual(options.mediaType, ['image']);
      options.success({ tempFiles: [{ tempFilePath: source + '.jpg' }] });
    };
    receipt.onPick(event({ source }));
    await receipt.scan.result;
    assert.equal(receipt.data.items[0].name, '鸡蛋');
    assert.equal(receipt.data.photo, source + '.jpg');
    receipt.backToInput();
  }
  assert.ok(!calls.includes('upload') && !calls.includes('cloud'));
});

test('access requires a verified app and exactly two distinct active members on every call', async () => {
  const forged = { action: 'list', table: 'ingredients', ...identity, member: true };
  for (const context of [{}, { ...identity, APPID: 'other' }, { ...identity, FROM_APPID: 'other' },
    { ...identity, OPENID: 'outsider' }]) {
    assert.deepEqual(await handle(db, context, forged), { error: 'FORBIDDEN' });
  }
  const own = await handle(db, { ...identity, OPENID: 'outsider' }, { action: 'binding', ...identity });
  assert.match(own.binding, /^[0-9a-f]{24}$/);
  assert.notEqual(own.binding, (await handle(db, identity, { action: 'binding' })).binding);
  const session = await handle(db, identity, { action: 'session' });
  assert.equal(session.member, true);
  assert.deepEqual(Object.keys(session).sort(), ['member', 'scope']);
  for (const config of [null, { active: false }, { openids: ['one'] }, { openids: ['one', 'one'] },
    { openids: ['one', 'two', 'other'] }, { openids: ['two', 'other'] }]) {
    try {
      rows.members = config ? [{ ...home, ...config }] : [];
      assert.deepEqual(await handle(db, identity, { action: 'session' }), { member: false });
      for (const action of ['get', 'list', 'add', 'update', 'remove', 'saveNote', 'saveMenu']) {
        assert.deepEqual(await handle(db, identity, { ...forged, action }), { error: 'FORBIDDEN' });
      }
    } finally { rows.members = [home]; }
  }
});

test('members share past records and calories but cannot access other owners, change ACLs or forge ownership', async () => {
  const other = { ...identity, OPENID: 'two' };
  const table = 'calorie_logs';
  rows[table] = ['one', 'two', 'visitor', null].map((_openid, i) => ({ _id: 'log-' + i, _openid, date: day, calories: 10 }));
  const invoke = (ctx, action, args) => handle(db, ctx, { table, action, ...args });
  const list = () => invoke(other, 'list', { start: day, end: day });
  assert.deepEqual((await list()).data.map((r) => r._id), ['log-0', 'log-1']);
  assert.deepEqual(await invoke(identity, 'get', { id: 'log-2' }), { data: [], more: false });
  for (const id of ['log-2', 'log-3']) {
    for (const action of ['update', 'remove']) {
      assert.equal((await invoke(identity, action, { id, data: { calories: 99 } })).error, 'NOT_FOUND');
    }
  }
  for (const name of ['members', 'constructor', '__proto__']) {
    assert.equal((await invoke(identity, 'list', { table: name })).error, 'INVALID');
  }
  assert.equal((await invoke(identity, 'add', { data: { food: { $ne: '' } } })).error, 'INVALID');
  await invoke(identity, 'add', { data: { date: day, calories: 100, _openid: 'visitor', _id: 'forged' } });
  const record = rows[table].at(-1);
  assert.equal(record._openid, 'one');
  assert.notEqual(record._id, 'forged');
  await invoke(other, 'update', { id: record._id, data: { calories: 150, _openid: 'two' } });
  assert.equal(record._openid, 'one');
  assert.equal((await list()).data.at(-1).calories, 150);
  assert.equal((await list()).data.some((r) => '_openid' in r), false);
  await invoke(other, 'remove', { id: record._id });
  assert.equal(rows[table].length, 4);
});

test('both members target a single shared dinner and separate caches', async () => {
  rows.menu = [];
  const other = { ...identity, OPENID: 'two' };
  const edit = (ctx) => handle(db, ctx, { action: 'saveMenu', table: 'menu', data: { date: day, items: recommend(day) } });
  await Promise.all([edit(identity), edit(other)]);
  assert.equal(rows.menu.length, 1);
  assert.deepEqual((await client.list('menu', day))[0].items, recommend(day));
  assert.notEqual((await handle(db, other, { action: 'session' })).scope, access.scope());
});

test('a saved shared dinner wins over an older record for the same date', async (t) => {
  const previous = rows.menu;
  t.after(() => { rows.menu = previous; });
  const partner = { ...identity, OPENID: 'two' };
  rows.menu = [{ _id: day, _openid: 'one', date: day, items: [{ recipeId: 'builtin-ribs', title: '旧菜单' }] }];
  const read = (caller) => handle(db, caller, { action: 'list', table: 'menu', start: day });
  assert.equal((await read(partner)).data[0]._id, day);
  await handle(db, partner, { action: 'saveMenu', table: 'menu', data: { date: day, items: recommend(day) } });
  assert.equal(rows.menu.length, 2);
  for (const caller of [identity, partner]) {
    const { data: [selected] } = await read(caller);
    assert.notEqual(selected._id, day);
    assert.deepEqual(selected.items, recommend(day));
  }
});

test('the foreground timer picks up a partner dinner and stops when leaving the page', async (t) => {
  const previous = rows.menu;
  const getPages = global.getCurrentPages;
  const menu = page('menu/index');
  let tick;
  t.mock.method(global, 'setTimeout', (callback, delay) => {
    assert.equal(delay, 10000);
    tick = callback;
    return 1;
  });
  t.mock.method(global, 'clearTimeout', () => { tick = undefined; });
  t.after(() => {
    menu.onUnload();
    global.getCurrentPages = getPages;
    rows.menu = previous;
    storage.clear();
  });
  storage.clear();
  rows.menu = [];
  global.getCurrentPages = () => [menu];
  await menu.onShow();
  const partner = { ...identity, OPENID: 'two' };
  const next = recommend(day, menu.data.menuItems);
  await handle(db, partner, { action: 'saveMenu', table: 'menu', data: { date: day, items: next } });
  assert.notDeepEqual(menu.data.menuItems.map((item) => item.recipeId), next.map((item) => item.recipeId));
  await tick();
  assert.deepEqual(menu.data.menuItems.map((item) => item.recipeId), next.map((item) => item.recipeId));
  assert.equal(typeof tick, 'function');
  menu.onHide();
  assert.equal(tick, undefined);
});

test('revocation locks previous pages, suppresses private cache, blocks deep links and presents read-only examples', async () => {
  const { readCache, writeCache } = require('../miniprogram/utils/cache');
  const current = page('menu/index');
  await current.onShow();
  await current.choose([{ title: 'private dish', recipeId: 'secret' }]);
  global.getCurrentPages = () => [current];
  try {
    rows.members = [];
    await assert.rejects(client.list('recipes'), /FORBIDDEN/);
    await current.onShow();
    assert.equal(current.data.locked, true);
    assert.equal(readCache('dinner'), null);
    assert.equal(writeCache('dinner', {}), false);
    const guest = page('menu/index');
    await guest.onShow();
    assert.equal(guest.data.member, false);
    assert.equal(guest.data.unavailable, false);
    assert.equal(JSON.stringify(guest.data).includes('private dish'), false);
    await guest.shuffle();
    assert.equal(rows.menu[0].items[0].title, 'private dish');
    for (const route of ['camera/index', 'ingredient/edit', 'ingredient/pick', 'recipes/edit']) {
      const editor = page(route);
      editor.onLoad({ id: 'secret' });
      await editor.onShow();
      assert.equal(editor.initialized, undefined);
    }
    const fridge = page('index/index');
    await fridge.onShow();
    assert.equal(fridge.data.total, 11);
    assert.equal(fridge.data.shelfPages[0].items.every((row) => row._id.startsWith('demo-')), true);
    await assert.rejects(client.add('ingredients', { name: 'test' }), /READ_ONLY/);
    offline = true;
    await access.refresh();
    await guest.onShow();
    assert.equal(guest.data.unavailable, true);
    assert.equal(guest.data.member, false);
  } finally {
    global.getCurrentPages = () => [];
    rows.members = [home];
    offline = false;
    await access.refresh();
  }
});

test('only a preconfigured owner can approve one specific account, cancel or finish enrollment', async () => {
  const owner = identity;
  const partner = { ...identity, OPENID: 'two' };
  const guest = { ...identity, OPENID: 'third' };
  const call = (ctx, action, id) => handle(db, ctx, { action, id });
  rows.members = [{ ...home, owner: 'one', openids: ['one'], enrolling: true }];
  try {
    const { binding } = await call(partner, 'binding');
    const self = await call(owner, 'binding');
    assert.equal((await call(owner, 'session')).enrollment, 'open');
    assert.equal((await call(owner, 'approve', self.binding)).error, 'INVALID');
    assert.equal((await call(guest, 'approve', binding)).error, 'FORBIDDEN');
    assert.equal((await call(partner, 'approve', binding)).error, 'FORBIDDEN');
    assert.equal((await call(owner, 'approve', binding)).ok, true);
    assert.equal((await call(owner, 'session')).enrollment, 'waiting');
    assert.equal((await call(guest, 'session', binding)).member, false);
    assert.equal((await call(owner, 'approve', '')).ok, true);
    assert.equal((await call(partner, 'session')).member, false);
    await call(owner, 'approve', binding);
    const note = { table: 'recipe_notes', id: 'builtin-mung' };
    await handle(db, owner, { ...note, action: 'saveNote', note: 'https://xhslink.com/a/example' });
    const first = await call(partner, 'session');
    assert.equal(first.member, true);
    assert.deepEqual(first, await call(partner, 'session'));
    assert.deepEqual(rows.members[0].openids, ['one', 'two']);
    assert.equal((await call(owner, 'session')).enrollment, undefined);
    assert.equal((await call(owner, 'approve', (await call(guest, 'binding')).binding)).error, 'INVALID');
    assert.equal((await call(guest, 'session')).member, false);
    assert.equal((await handle(db, partner, { ...note, action: 'get' })).data[0].note, 'https://xhslink.com/a/example');
  } finally { rows.members = [home]; }
});

test('background pages stay covered until the foreground identity check completes', async () => {
  const p = page('menu/index');
  await p.onShow();
  global.getCurrentPages = () => [p];
  try {
    assert.equal(p.data.member, true);
    access.suspend();
    assert.equal(p.data.locked, true);
    await p.onShow();
    assert.equal(p.data.locked, true);
    const check = access.resume();
    const show = p.onShow();
    assert.equal(p.data.locked, true);
    await Promise.all([check, show]);
    assert.equal(p.data.locked, false);
    assert.equal(p.data.member, true);
  } finally {
    p.onUnload();
    global.getCurrentPages = () => [];
    await access.resume();
  }
});

test('storage tabs combine with date filters, list mode and compact last shelves', async (t) => {
  storage.clear();
  const previous = rows.ingredients;
  t.after(() => { rows.ingredients = previous; storage.clear(); });
  const { examples } = require('../miniprogram/utils/demo');
  rows.ingredients = examples('ingredients').map((row) => ({ ...row, _openid: 'one' }));
  const fridge = page('index/index');
  await fridge.onShow();
  const state = fridge.data;
  const zone = (name) => fridge.selectZone(event({ index: state.zones.indexOf(name) }));
  assert.deepEqual(state.counts, [11, 8, 1, 2]);
  assert.equal(state.shelfRows, 3);
  fridge.turnShelf(event({ step: 1 }));
  assert.equal(state.shelfRows, 1);
  assert.deepEqual(state.shelfPages[1].items.map((r) => r.name), ['红豆', '绿豆']);
  fridge.turnShelf(event({ step: -1 }));
  assert.equal(state.shelfRows, 3);
  fridge.onShelfChange({ detail: { source: 'touch', current: 1 } });
  assert.equal(state.shelfRows, 1);
  fridge.toggleView();
  assert.equal(state.showList, true);
  assert.equal(state.listItems.length, 11);
  zone('常温');
  assert.equal(state.shelfIndex, 0);
  assert.deepEqual(state.listItems.map((r) => r.name), ['红豆', '绿豆']);
  zone('冷冻');
  assert.deepEqual(state.listItems.map((r) => r.sticker), ['hand-pancake']);
  fridge.selectGroup({ detail: { value: '1' } });
  assert.equal(state.showList, false);
  assert.equal(state.listItems.length, 0);
  zone('冷藏');
  assert.equal(state.showList, true);
  assert.equal(state.listItems.length, 1);
  fridge.resetFilters();
  fridge.toggleView();
  assert.equal(state.showList, false);
  assert.equal(state.shelfRows, 3);
  zone('冷藏');
  assert.equal(state.shelfPages[0].items.length, 8);
  assert.equal(state.shelfPages[0].items.find((item) => item.name === '生菜').sticker, 'lettuce');
  rows.ingredients = [{ name: '手抓饼', _id: 'legacy', _openid: 'one' }];
  await fridge.loadIngredients();
  assert.equal(state.shelfRows, 0);
  zone('冷冻');
  assert.equal(state.shelfRows, 1);
  assert.equal(state.shelfPages[0].items[0].location, '冷冻');
});

test('lettuce and frozen pancakes are searchable and match English receipts', () => {
  const { searchFoods } = require('../miniprogram/utils/stickers');
  const { parseReceipt } = require('../miniprogram/utils/receipt');
  assert.equal(searchFoods('蔬菜', '')[0].name, '生菜');
  assert.equal(searchFoods('主食干货', '')[0].name, '手抓饼');
  assert.equal(sticker('手抓饼皮'), 'hand-pancake');
  assert.notEqual(sticker('生菜'), sticker('卷心菜'));
  assert.equal(defaultLocation('手抓饼'), '冷冻');
  assert.equal(estimate('手抓饼', '冷冻', '2026-01-01'), '2026-04-01');
  assert.equal(estimate('手抓饼', '常温', '2026-01-01'), '');
  assert.equal(defaultLocation('生菜'), '冷藏');
  assert.equal(estimate('生菜', '冷藏', '2026-01-01'), '2026-01-04');
  assert.deepEqual(parseReceipt('GREEN ONION PANCAKES 5 PC\nROMAINE LETTUCE\nICEBERG LETTUCE').map((row) => row.name),
    ['手抓饼', '生菜', '生菜']);
});

test('a failed identity check keeps a verified member on the page, an explicit denial does not', async (t) => {
  const { callFunction } = wx.cloud;
  const relaunch = t.mock.method(wx, 'reLaunch', () => {});
  const p = page('menu/index');
  await p.onShow();
  global.getCurrentPages = () => [p];
  const resume = async () => {
    access.suspend();
    await Promise.all([access.resume(), p.onShow()]);
  };
  try {
    for (const failure of [async () => { throw Error('network'); }, async () => ({ result: { error: 'UNAVAILABLE' } })]) {
      wx.cloud.callFunction = failure;
      await resume();
      assert.equal(p.data.member, true);
      assert.equal(p.data.locked, false);
    }
    assert.equal(relaunch.mock.callCount(), 0);
    wx.cloud.callFunction = callFunction;
    rows.members = [];
    await resume();
    assert.equal(access.scope(), '');
    assert.equal(p.data.locked, true);
    assert.equal(relaunch.mock.callCount(), 1);
  } finally {
    p.onUnload();
    global.getCurrentPages = () => [];
    wx.cloud.callFunction = callFunction;
    rows.members = [home];
    await access.refresh();
  }
});

test('the food log opens on the current day after midnight without moving a draft', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 4, 1, 23, 50) });
  const fresh = page('calories/index');
  const draft = page('calories/index');
  await draft.onShow();
  draft.setData({ food: '夜宵' });
  t.mock.timers.setTime(new Date(2026, 4, 2, 8).getTime());
  await fresh.onShow();
  assert.equal(fresh.data.date, '2026-05-02');
  await draft.onShow();
  assert.equal(draft.data.date, '2026-05-01');
  fresh.onUnload();
  draft.onUnload();
});

test('a double tap saves one recipe, wish or shopping item', async () => {
  for (const [route, table, method, input] of [
    ['recipes/edit', 'recipes', 'onSave', { title: '新菜' }],
    ['wishlist/index', 'wishlist', 'onSave', { title: '新菜' }],
    ['shopping/index', 'shopping_list', 'onAdd', { name: '番茄' }]
  ]) {
    rows[table] = [];
    const p = page(route);
    p.setData({ member: true, ...input });
    await Promise.all([p[method](), p[method]()]);
    assert.equal(rows[table].length, 1, route);
  }
});

test('long recipe text and links are not cut at the 140 character input default', () => {
  for (const [route, handlers] of [
    ['recipes/edit', ['onSeasoningsInput', 'onStepsInput', 'onNotesInput', 'onRefLinkInput']],
    ['wishlist/index', ['onLinkInput']]
  ]) {
    const wxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages', route + '.wxml'), 'utf8');
    for (const handler of handlers) {
      const tag = wxml.match(/<(?:input|textarea)[^>]*>/g).find((item) => item.includes('"' + handler + '"'));
      assert.ok(Number((tag.match(/maxlength="(\d+)"/) || [])[1]) >= 2048, handler);
    }
  }
});
