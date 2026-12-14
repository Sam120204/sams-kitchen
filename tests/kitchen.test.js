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
    assert.ok(new URL(r.searchLink).searchParams.get('keyword').includes(r.title));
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

const rows = { menu: [], recipes: [], shopping_list: [], ingredients: [] };
const storage = new Map();
let offline = false;
const db = {
  serverDate: () => new Date(),
  collection(name) {
    let result = rows[name];
    return {
      orderBy() { return this; },
      where() { return this; },
      skip(n) { result = result.slice(n); return this; },
      limit(n) { result = result.slice(0, n); return this; },
      doc(id) { result = result.find((r) => r._id === id); return this; },
      async get() {
        if (offline) throw Error('offline');
        return { data: result };
      },
      async set({ data }) { rows[name] = [data]; },
      async update({ data }) { Object.assign(result, data); },
      async add({ data }) { rows[name].push(data); }
    };
  }
};
global.wx = {
  cloud: { database: () => db }, setNavigationBarTitle() {}, navigateBack() {}, showToast() {},
  getStorageSync: (key) => storage.get(key),
  setStorageSync: (key, value) => storage.set(key, value)
};
function page(route) {
  let result;
  global.Page = (config) => {
    result = { ...config, setData(data) { Object.assign(this.data, data); } };
  };
  require('../miniprogram/pages/' + route);
  return result;
}
const event = (dataset) => ({ currentTarget: { dataset } });

test('legacy dates survive edits and sticker swaps, prices scale with quantity', async () => {
  const old = { _id: 'legacy', name: '排骨', quantity: '3 包', suggestedEatDate: '2026-01-06',
    createdAt: new Date(2026, 0, 1) };
  rows.ingredients = [old];
  const editor = page('ingredient/edit');
  await editor.onLoad({ id: old._id });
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

test('menu uses stock beyond page one, generates a deduplicated list and falls back offline', async () => {
  rows.ingredients = Array.from({ length: 40 }, (_, i) => ({ name: '自定义' + i }));
  rows.ingredients.push({ name: '绿豆' });
  const menu = page('menu/index');
  await menu.loadAll();
  menu.onSearch({ detail: { value: '绿豆' } });
  assert.equal(menu.data.recipes[0].missingText, '冰糖');
  await menu.onToggle(event({ id: 'builtin-mung' }));
  menu.clearFilter();
  await menu.onToggle(event({ id: 'builtin-red' }));
  assert.equal(rows.menu[0].items.length, 2);
  const cart = page('shopping/index');
  await cart.onGenerateFromMenu();
  await cart.onGenerateFromMenu();
  assert.deepEqual(rows.shopping_list.map((r) => r.name).sort(), ['冰糖', '红豆', '陈皮'].sort());
  offline = true;
  await menu.loadAll();
  assert.equal(menu.data.recipes.length, 34);
  assert.ok(menu.data.error);
  assert.equal(menu.data.recipes[0].missingText, undefined);
  offline = false;
});

test('personal note links are validated and isolated per dish', () => {
  const detail = page('recipes/detail');
  detail.onLoad({ id: 'builtin-mung' });
  detail.onDraft({ detail: { value: 'https://xhslink.com.invalid/unsafe' } });
  detail.saveNote();
  assert.equal(storage.size, 0);
  detail.onDraft({ detail: { value: '分享绿豆汤 http://xhslink.com/a/sample 来看看' } });
  detail.saveNote();
  assert.equal(detail.data.note, 'http://xhslink.com/a/sample');
  detail.onLoad({ id: 'builtin-red' });
  assert.equal(detail.data.note, '');
  detail.onLoad({ id: 'builtin-mung' });
  assert.equal(detail.data.note, 'http://xhslink.com/a/sample');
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
