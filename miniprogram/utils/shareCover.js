// WeChat renders mini-program cards at 5:4. Draw directly from packaged
// stickers so the preview never captures the phone chrome or an open sheet.
const WIDTH = 750;
const HEIGHT = 600;
const DEFAULT_COVER = '/assets/kitchen-share.png';

function loadImage(canvas, src) {
  return new Promise((resolve, reject) => {
    const image = canvas.createImage();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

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

module.exports = { copyBrandCover, renderBrandCover };
