function todayStr() {
  return localDate(new Date());
}

function localDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function diffDays(from, to) {
  const a = new Date(from + 'T00:00:00');
  const b = new Date(to + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}

function countdownLabel(suggestedEatDate) {
  const diff = diffDays(todayStr(), suggestedEatDate);
  if (diff < 0) return `已超过建议日期 ${-diff} 天`;
  if (diff === 0) return '建议今天吃完';
  return `建议 ${diff} 天内吃完`;
}

module.exports = { localDate, todayStr, diffDays, countdownLabel };
