const catalog = require('./foods');
const { foodKey } = require('./stickers');

// Receipt-only vocabulary. Do not turn these abbreviations into stock aliases.
const extra = {
  apple: ['gala appl', 'apples gala', 'honeycrisp'],
  banana: ['bananas', 'banane', 'bananes'],
  mandarin: ['mandarins', 'clementines'], 'crystal-pear': ['korean pear'],
  blueberry: ['blueberries'], strawberry: ['strawberries'], cherry: ['cherries'],
  raspberry: ['raspberries'], blackberry: ['blackberries'], avocado: ['avocados'],
  peach: ['peaches'], mango: ['mangoes'], kiwi: ['kiwifruit'],
  'green-grape': ['grapes green', 'grn grapes', 'green grapes'],
  potato: ['potatoes'], tomato: ['tomatoes', 'tomato roma', 'roma tomatoes'],
  'cherry-tomato': ['cherry tomatoes', 'grape tomatoes'],
  'baby-napa': ['baby napa'], greens: ['baby bok choy', 'bok choi'],
  napa: ['napa cabbage', 'chinese cabbage'], lettuce: ['romaine hearts', 'grn leaf lettuce'],
  'hand-pancake': ['taiwan pancake', 'flaky pancake', 'hand grabbed pancake'],
  scallion: ['green onions'], pepper: ['bell peppers', 'sweet peppers'],
  'button-mushroom': ['white mushrooms'], mushroom: ['mushrooms'],
  ribs: ['pork ribs', 'pork back ribs', 'pork side ribs', 'pork spare ribs', 'pork spareribs', 'pk ribs'],
  belly: ['pork belly'], 'belly-slice': ['sliced pork belly', 'pork belly slices'],
  spine: ['pork neck bones', 'pork backbone'], loin: ['pork tenderloin'],
  brisket: ['beef brisket'], shank: ['beef shank'], tendon: ['beef tendon'],
  mince: ['ground pork', 'ground chicken', 'grnd beef'],
  wings: ['chicken wings', 'chkn wings', 'chick wings'],
  thigh: ['chicken thigh', 'chkn thigh', 'chkn thgh', 'chkn thghs'],
  breast: ['chkn brst', 'chkn breast', 'chicken brst'],
  hen: ['whole chicken'], drumstick: ['drumsticks', 'chicken legs'],
  eggs: ['large eggs', 'lg eggs', 'eggs lg', 'brown eggs', 'egg large'],
  curd: ['cream cheese'], yogurt: ['yogourt'], milk: ['homo milk'],
  mung: ['mung beans'], adzuki: ['red beans', 'adzuki beans'],
  noodles: ['rice noodles'], brown: ['brown sugar'], starch: ['corn starch', 'cornstarch'],
  dark: ['dark soy sauce'], juice: ['orange juice', 'apple juice', 'grape juice'],
  chocolate: ['milk chocolate'], icecream: ['ice cream']
};

// A generic receipt line cannot tell us which cut was purchased.
const generic = { pork: '猪肉', beef: '牛肉', chicken: '鸡肉', mushroom: '蘑菇', fish: '鱼' };
const words = [];
for (const [key, name, ...aliases] of Object.values(catalog).flat()) {
  for (const word of aliases.concat(extra[key] || [])) {
    if (!/^[a-z ]+$/.test(word)) continue;
    words.push({ word, name: generic[word] || name });
    if (word.includes(' ')) words.push({ word: word.replace(/ /g, ''), name });
  }
}
words.sort((a, b) => b.word.length - a.word.length);
const skip = /\b(subtotal|total|change|hst|gst|pst|tax|payment|pay|debit|credit|visa|mastercard|coupon|discount|savings?|refund|void|deposit|points|cashier|member|balance|tender|loyalty|rewards|card|cash|return|soap|shampoo|detergent)\b/i;
const units = {
  kg: '千克', g: '克', lb: '磅', lbs: '磅', oz: '盎司', ml: '毫升', l: '升',
  ct: '个', pc: '个', pcs: '个', ea: '个', pk: '包', pack: '包', doz: '打'
};
const measure = /(?:^|\s)(\d{1,4}(?:\.\d{1,3})?)\s*(kg|g|lbs?|oz|ml|l|ct|pcs?|ea|pk|pack|doz)\b/i;

function quantity(line) {
  // Only explicit amounts before a unit price. A bare PLU or total isn't a count.
  const product = line.split(/[@$]/)[0].replace(/([a-z])(\d)/ig, '$1 $2')
    .replace(/(\d)\s*[.,]\s*(\d)/g, '$1.$2');
  const count = product.match(/(?:^|\s)(\d{1,3})\s*[x×]\s*(?=[a-z\d$]|$)/i);
  const weight = product.replace(/(\d)[x×](?=\d)/ig, '$1 ').match(measure);
  if (weight && weight[1].includes('.') && /^(ct|pcs?|ea|pk|pack|doz)$/i.test(weight[2])) return '';
  if (count) return count[1] + ' 份' + (weight ? ' × ' + weight[1] + ' ' + units[weight[2].toLowerCase()] : '');
  if (weight) return weight[1] + ' ' + units[weight[2].toLowerCase()];
  const each = line.match(/(?:^|\s)(\d{1,3})\s*@\s*\$?\d/);
  return each ? each[1] + ' 份' : '';
}

function receiptName(line) {
  const chinese = line.match(/[一-鿿]{2,}/g);
  const local = chinese && chinese.find((term) => foodKey(term));
  if (local) return local;
  const text = ' ' + line.toLowerCase().replace(/[^a-z]+/g, ' ').trim() + ' ';
  const match = words.find(({ word }) => text.includes(' ' + word + ' ') || text.includes(' ' + word + 's '));
  return match ? match.name : '';
}

function parseReceipt(text) {
  const lines = text.split(/[\r\n]+/).map((line) => line.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const items = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (skip.test(line)) continue;
    const name = receiptName(line);
    if (!name) continue;
    let amount = quantity(line);
    const next = lines[i + 1];
    let source = line;
    if (!amount && next && /^\d+(?:\.\d+)?\s*(?:kg|g|lbs?|oz|ml|l|@|x)/i.test(next) && !skip.test(next) && !receiptName(next)) {
      amount = quantity(next);
      if (amount) source += ' · ' + next;
    }
    items.push({ name, quantity: amount, source });
  }
  return items;
}

module.exports = { parseReceipt };
