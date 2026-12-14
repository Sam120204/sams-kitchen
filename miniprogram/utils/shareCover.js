// WeChat renders mini-program cards at 5:4. Draw directly from packaged
// stickers so the preview never captures the phone chrome or an open sheet.
const WIDTH = 750;
const HEIGHT = 600;
const DEFAULT_COVER = '/assets/kitchen-share.png';

function drawCover(ctx, images, items, total) {
  const { sam, rice, plates } = images;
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

  ctx.drawImage(sam, 158, 58, 126, 126);
  label('Sam 小厨房', 430, 122, 54, '#453224', 320);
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
  const caption = total > 2 ? '共 ' + total + ' 道菜 · 配紫米饭' : '紫米饭 · 每人一碗';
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
  const [sam, rice, ...plates] = await Promise.all([
    '/assets/sam.png', '/assets/food/purple-rice.png', ...items.map((item) => item.image)
  ].map((src) => loadImage(canvas, src)));
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  drawCover(canvas.getContext('2d'), { sam, rice, plates }, items, menuItems.length);
  return exportCanvas(canvas);
}

// WeChat's share preview may resolve a package asset as a broken URL.
// Export a real WeChat temp file, just like the dinner-specific cover.
async function renderBrandCover(canvas) {
  const brand = await loadImage(canvas, DEFAULT_COVER);
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.getContext('2d').drawImage(brand, 0, 0, WIDTH, HEIGHT);
  return exportCanvas(canvas);
}

function exportCanvas(canvas) {
  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvas, width: WIDTH, height: HEIGHT, destWidth: WIDTH, destHeight: HEIGHT,
      success: (result) => resolve(result.tempFilePath),
      fail: reject
    });
  });
}

// Fall back to a sandbox file on devices where canvas export is unavailable.
function copyBrandCover() {
  try {
    const fs = wx.getFileSystemManager();
    const path = wx.env.USER_DATA_PATH + '/sam-kitchen.png';
    fs.writeFileSync(path, fs.readFileSync(DEFAULT_COVER.slice(1)));
    return path;
  } catch (err) {
    return '';
  }
}

module.exports = { copyBrandCover, drawCover, renderBrandCover, renderCover };
