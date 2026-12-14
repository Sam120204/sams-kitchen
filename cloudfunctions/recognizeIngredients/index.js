const cloud = require('wx-server-sdk');

cloud.init({ env: process.env.TCB_ENV || process.env.SCF_NAMESPACE || cloud.DYNAMIC_CURRENT_ENV });

const PROMPT = '请识别图片中的食材（买菜小票、包装或摊位照片均可），只返回 JSON 数组，每项为 {"name": 食材名称, "quantity": 数量或分量}，不要返回任何其他文字。';

function parseItems(text) {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    const arr = JSON.parse(match[0]);
    return arr
      .filter((i) => i && i.name)
      .map((i) => ({ name: String(i.name).trim(), quantity: String(i.quantity || '').trim() }));
  } catch (e) {
    return [];
  }
}

exports.main = async (event) => {
  const { fileID } = event;
  if (!fileID) return { items: [], error: '缺少 fileID' };

  const { fileList } = await cloud.getTempFileURL({ fileList: [fileID] });
  const url = fileList[0] && fileList[0].tempFileURL;
  if (!url) return { items: [], error: '获取图片临时链接失败' };

  const ai = cloud.ai();
  const model = ai.createModel('cloudbase');
  const res = await model.generateText({
    model: 'glm-4v-flash',
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: PROMPT },
          { type: 'image_url', image_url: { url } }
        ]
      }
    ]
  });

  const text = (res.choices && res.choices[0] && res.choices[0].message.content) || '';
  return { items: parseItems(text) };
};
