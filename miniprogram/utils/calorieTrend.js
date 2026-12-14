const { localDate, diffDays } = require('./date');

const ranges = ['周', '月', '3 个月', '6 个月', '1 年'];
const months = [0, 1, 3, 6, 12];

function parts(date) {
  return date.split('-').map(Number);
}

function addDays(date, n) {
  const [y, m, d] = parts(date);
  return localDate(new Date(y, m - 1, d + n));
}

function moveDate(date, index, direction) {
  if (!index) return addDays(date, 7 * direction);
  const [y, m, d] = parts(date);
  const target = m - 1 + months[index] * direction;
  const last = new Date(y, target + 1, 0).getDate();
  return localDate(new Date(y, target, Math.min(d, last)));
}

function periodFor(date, index) {
  const [y, m, d] = parts(date);
  if (!index) {
    const start = addDays(date, -((new Date(y, m - 1, d).getDay() + 6) % 7));
    const end = addDays(start, 6);
    return { start, end, label: start.replace(/-/g, '.') + ' – ' + end.slice(5).replace('-', '.') };
  }
  const start = localDate(new Date(y, m - months[index], 1));
  const end = localDate(new Date(y, m, 0));
  const label = index === 1 ? y + ' 年 ' + m + ' 月' :
    start.slice(0, 7).replace('-', '.') + ' – ' + end.slice(0, 7).replace('-', '.');
  return { start, end, label };
}

function summarize(rows, date, index) {
  const { start, end } = periodFor(date, index);
  const daily = new Map();
  for (const row of rows) {
    if (!row.date || row.date < start || row.date > end) continue;
    const energy = Number(row.calories);
    if (!daily.has(row.date)) daily.set(row.date, 0);
    if (Number.isFinite(energy) && energy > 0) daily.set(row.date, daily.get(row.date) + energy);
  }
  const monthly = index > 1;
  const count = monthly ? months[index] : diffDays(start, end) + 1;
  const [year, month] = parts(start);
  const bars = Array.from({ length: count }, (_, i) => {
    const day = monthly ? localDate(new Date(year, month - 1 + i, 1)) : addDays(start, i);
    const key = monthly ? day.slice(0, 7) : day;
    const monthLabel = String(Number(day.slice(5, 7)));
    const label = monthly ? monthLabel + (count === 12 ? '' : '月') :
      index === 0 ? '一二三四五六日'[i] : (i % 7 === 0 && count - i > 3 || i === count - 1 ? String(i + 1) : '');
    return { key, label, date: day, value: 0, active: date.startsWith(key) };
  });
  const entries = [...daily.entries()].sort(([a], [b]) => b.localeCompare(a));
  let total = 0;
  let days = 0;
  for (const [day, value] of entries) {
    const key = monthly ? day.slice(0, 7) : day;
    const bar = bars.find((b) => b.key === key);
    bar.value += value;
    if (!bar.hasLog) bar.date = day;
    bar.hasLog = true;
    total += value;
    if (value > 0) days++;
  }
  const highest = Math.max(...bars.map((b) => b.value));
  const step = highest > 10000 ? 1000 : highest > 1000 ? 100 : 10;
  const ceiling = Math.ceil(highest / step) * step;
  return {
    total, days, average: days ? Math.round(total / days) : 0, ceiling,
    bars: bars.map((bar) => ({
      ...bar, height: bar.value ? Math.max(2, Math.round(bar.value / ceiling * 100)) : 0
    })),
    entries: entries.map(([day, value]) => ({ date: day, value }))
  };
}

module.exports = { ranges, moveDate, periodFor, summarize };
