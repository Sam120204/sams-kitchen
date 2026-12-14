// WeChat renders mini-program cards at 5:4. Draw directly from packaged
// stickers so the preview never captures the phone chrome or an open sheet.
const WIDTH = 750;
const HEIGHT = 600;
const DEFAULT_COVER = '/assets/kitchen-share.png';

function drawCover(ctx, images, items, total) {
  const { pan, rice, plates } = images;
  function box(x, y, width, height, radius, color) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function label(text, x, y, size, color, maxWidth) {
    ctx.font = 'bold ' + size + 'px sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const width = ctx.measureText(text).width;
    if (width > maxWidth) {
      const smaller = Math.max(32, Math.floor(size * maxWidth / width));
      ctx.font = 'bold ' + smaller + 'px sans-serif';
      if (ctx.measureText(text).width > maxWidth) {
        const chars = Array.from(text).slice(0, 32);
        while (chars.length && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop();
        text = chars.join('') + '…';
      }
    }
    ctx.fillText(text, x, y);
  }
  function sparkle(x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    for (const [dx, dy] of [[0.24,-0.24],[0.78,0],[0.24,0.24],[0,1],[-0.24,0.24],[-0.78,0],[-0.24,-0.24]]) {
      ctx.lineTo(x + dx * size, y + dy * size);
    }
    ctx.fillStyle = '#e9a537';
    ctx.fill();
  }

  ctx.fillStyle = '#f7f2db';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = 'rgba(98,145,81,0.28)';
  for (let p = 0; p < WIDTH; p += 60) {
    ctx.fillRect(p, 0, 30, HEIGHT);
    ctx.fillRect(0, p, WIDTH, 30);
  }
  box(32, 40, 686, 538, 40, '#c8b993');
  box(32, 32, 686, 538, 40, '#fffaf0');
  ctx.save();
  ctx.translate(375, 35);
  ctx.rotate(-0.045);
  ctx.fillStyle = '#f6cb78';
  ctx.fillRect(-91, -22, 182, 44);
  ctx.fillStyle = '#ffde9e';
  for (let x = -90; x < 80; x += 28) ctx.fillRect(x, -22, 14, 44);
  ctx.restore();

  ctx.drawImage(pan, 166, 70, 116, 106);
  label('Sam 的厨房', 430, 122, 54, '#453224', 320);
  sparkle(112, 135, 20);
  sparkle(135, 103, 10);
  sparkle(638, 112, 21);
  sparkle(659, 139, 9);

  const single = items.length === 1;
  items.forEach((item, index) => {
    const center = single ? 375 : 218 + index * 314;
    const size = single ? 280 : 264;
    ctx.drawImage(plates[index], center - size / 2, 282 - size / 2, size, size);
    label(item.title, center, 431, 40, '#3d2b1d', single ? 604 : 300);
  });
  const caption = total > 2 ? '共 ' + total + ' 道菜 · 配白米饭' : '白米饭 · 每人一碗';
  ctx.drawImage(rice, 184, 464, 86, 86);
  label(caption, 427, 508, 32, '#4c653c', 320);
}

function loadImage(canvas, src) {
  return new Promise((resolve, reject) => {
    const image = canvas.createImage();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function renderCover(canvas, menuItems) {
  const items = menuItems.slice(0, 2);
  const [pan, rice, ...plates] = await Promise.all([
    '/assets/food/pan.png', '/assets/food/rice.png', ...items.map((item) => item.image)
  ].map((src) => loadImage(canvas, src)));
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  drawCover(canvas.getContext('2d'), { pan, rice, plates }, items, menuItems.length);
  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvas, width: WIDTH, height: HEIGHT, destWidth: WIDTH, destHeight: HEIGHT,
      success: (result) => resolve(result.tempFilePath),
      fail: reject
    });
  });
}

module.exports = { DEFAULT_COVER, drawCover, renderCover };
