const { defaultLocation } = require('./storage');
const { todayStr, localDate } = require('./date');

// Public examples only. These rows are never sent to the kitchen or persisted.
function examples(table, start, end) {
  const today = todayStr();
  const date = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return localDate(d);
  };
  let rows = [];
  if (table === 'ingredients') {
    rows = [
      ['紫米饭', '2 碗', 1], ['生菜', '2 棵', 2], ['排骨', '500 克', 3],
      ['水晶梨', '3 个', 3], ['葡萄', '1 串', 7],
      ['橘子', '5 个', 10], ['鸡蛋', '6 个', 21], ['苹果', '4 个', 28], ['手抓饼', '5 张', 45],
      ['红豆', '1 包', 60], ['绿豆', '1 包', 70]
    ].map(([name, quantity, days]) => ({
      name, quantity, location: defaultLocation(name), createdAt: today, suggestedEatDate: date(days)
    }));
  } else if (table === 'shopping_list') {
    rows = ['番茄', '鸡翅', '土豆', '鸡蛋'].map((name, i) => ({ name, checked: i === 3 }));
  } else if (table === 'wishlist') {
    rows = [{ title: '红烧排骨', note: '多加一点土豆' }, { title: '绿豆汤', note: '少糖' }];
  } else if (table === 'calorie_logs') {
    rows = ['番茄鸡蛋', '彩椒牛肉丝', '红烧排骨', '可乐鸡翅', '蒜香口蘑鸡', '虾仁炒蛋', '咖喱土豆鸡腿肉']
      .map((food, i) => ({ date: date(i - 6), meal: '晚餐', food, calories: [280, 360, 520, 400, 380, 320, 590][i], amount: '1 份' }))
      .filter((row) => row.date >= start && row.date <= end);
  }
  return rows.map((row, i) => ({ ...row, _id: 'demo-' + i }));
}

module.exports = { examples };
