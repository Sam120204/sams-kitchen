// VisionKit static OCR, available from WeChat base library 2.27.0.
// https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/visionkit/ocr.html
const unsupported = '当前微信或设备不支持图片识别，请更新微信或粘贴小票文字。';
const failed = '这张图片暂时无法识别，请重拍或粘贴小票文字。';

function available() {
  return typeof wx.createVKSession === 'function' && typeof wx.createOffscreenCanvas === 'function';
}

// Some clients also provide subtext and a four-corner box for each fragment.
// Regroup left and right columns only when we actually have coordinates.
function textFromAnchors(anchors) {
  if (!Array.isArray(anchors)) return '';
  const blocks = anchors.filter(Boolean);
  const parts = [];
  for (const { subtext, box } of blocks) {
    if (typeof subtext !== 'string' || !subtext.trim() || !Array.isArray(box) || box.length !== 4) continue;
    if (!box.every((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))) continue;
    const ys = box.map((p) => p.y);
    parts.push({
      text: subtext.trim(), x: box[0].x, y: ys.reduce((a, b) => a + b, 0) / 4,
      height: Math.max(...ys) - Math.min(...ys)
    });
  }
  const texts = blocks.map((b) => typeof b.text === 'string' ? b.text.trim() : '').filter(Boolean);
  const full = texts.find((text) => /[\r\n]/.test(text));
  const positioned = parts.length && parts.length === blocks.length;
  const coversFullText = !full || parts.map((p) => p.text).join('').length >= full.replace(/\s/g, '').length;
  if (positioned && coversFullText) {
    const rows = [];
    for (const part of parts.sort((a, b) => a.y - b.y)) {
      const row = rows[rows.length - 1];
      if (row && part.y - row[0].y < Math.min(part.height, row[0].height) * 0.55) row.push(part);
      else rows.push([part]);
    }
    return rows.map((row) => row.sort((a, b) => a.x - b.x).map((p) => p.text).join(' ')).join('\n');
  }
  // The public API guarantees text only. Some SDKs repeat the full text on each box.
  if (full && texts.every((t) => full.includes(t))) return full;
  return texts.join('\n');
}

function pixels(image, canvas) {
  // Bound the RGBA buffer to ~12 MiB, keeping small print legible on long receipts.
  if (!image.width || !image.height) throw Error('invalid image');
  const scale = Math.min(1, 3200 / Math.max(image.width, image.height),
    Math.sqrt(3000000 / (image.width * image.height)));
  const width = canvas.width = Math.max(1, Math.floor(image.width * scale));
  const height = canvas.height = Math.max(1, Math.floor(image.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, width, height);
  return { width, height, frameBuffer: ctx.getImageData(0, 0, width, height).data.buffer };
}

function startError(code) {
  if ([2000002, 2000003, 2000004].includes(code)) return unsupported;
  if ([104, 2003001, 2003002].includes(code)) return '相机权限未开启，可在设置中允许访问，或粘贴小票文字。';
  if ([112, 1025].includes(code)) return '微信隐私授权暂不可用，请先粘贴小票文字。';
  return failed;
}

function scanReceipt(path) {
  let cancel;
  const result = new Promise((resolve, reject) => {
    let done = false;
    let session;
    let image;
    let started = false;
    const timer = setTimeout(() => finish('识别超时，请把长小票分段拍摄或粘贴文字。'), 20000);

    function finish(error, text) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (image) image.onload = image.onerror = null;
      if (started) {
        try { session.stop(); } catch (err) { /* Already stopped. */ }
      }
      if (session) {
        try { session.destroy(); } catch (err) { /* Session may have failed to start. */ }
      }
      if (error) reject(Error(error));
      else resolve(text);
    }

    cancel = () => finish('已取消识别');
    if (!available()) return finish(unsupported);
    try {
      const canvas = wx.createOffscreenCanvas({ type: '2d', width: 1, height: 1 });
      image = canvas.createImage();
      image.onerror = () => finish(failed);
      image.onload = () => {
        if (done) return;
        try {
          const frame = pixels(image, canvas);
          session = wx.createVKSession({ version: 'v1', track: { OCR: { mode: 2 } } });
          if (!session || typeof session.runOCR !== 'function') return finish(unsupported);
          session.on('updateAnchors', (anchors) => {
            if (done || !started) return;
            const text = textFromAnchors(anchors);
            if (!text) return finish('没有读到文字，请对焦商品行，避开反光后再拍。');
            finish(null, text);
          });
          session.start((code) => {
            if (done) return;
            if (code) return finish(startError(code));
            started = true;
            try { session.runOCR(frame); } catch (err) { finish(failed); }
          });
        } catch (err) { finish(failed); }
      };
      image.src = path;
    } catch (err) { finish(failed); }
  });
  return { result, cancel };
}

module.exports = { available, scanReceipt, textFromAnchors };
