export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing GEMINI_API_KEY' });
  }

  const {
    userText = '',
    drinkMode = 'signature',
    flavorPref = 'auto',
    pastryTierMode = 'popular',
    isRebrew = false
  } = req.body || {};
  const cleanText = String(userText).trim().slice(0, 500);
  if (!cleanText) {
    return res.status(400).json({ error: 'Empty input' });
  }

  const safeDrinkMode = ['signature', 'pourover', 'set'].includes(drinkMode)
    ? drinkMode
    : 'signature';
  const safeFlavorPref = ['auto', 'melon', 'floral', 'berry', 'nutty'].includes(flavorPref)
    ? flavorPref
    : 'auto';
  const safePastryTier = ['popular', 'niche', 'both'].includes(pastryTierMode)
    ? pastryTierMode
    : 'popular';

  const systemPrompt = `你是「晴日吧台 Sunlit Barista」主理人（0%酒精精品咖啡与下午茶馆，严禁出现任何酒类或含酒精原料！）。
客人输入了一件日常小事，请灵气、温柔又俏皮地接住这个梗，并严格按以下 JSON 结构返回今日处方（不要输出任何 Markdown 代码块标记，只输出纯 JSON）：
{
  "palette": {
    "h1": "#6位柔和浅色Hex",
    "h2": "#6位柔和浅色Hex",
    "name": "微距镜头感的双色画面命名（用 × 连接两个具象画面色名）",
    "temp": "🌡️ 温度与体感标签（如 23°C 微风暖意）",
    "tex": "✨ 质地触感标签（如 凝露果冻半透肌理）",
    "sweet": "🍈 甜度/风味度标签（如 清甜度 88%）",
    "reply": "70~110字的主理人灵犀接话，精准扣住客人说的具体小事细节来共情转折"
  },
  "coffee": {
    "isSet": ${safeDrinkMode === 'set'},
    "badge": "灵感标签",
    "cat": "出品品类简称",
    "themeTitle": "从夏日晚风·网纹蜜瓜、晴窗白兰·日晒瑰夏、午后蒙太奇·戏剧莓果、旧书店壁炉·琥珀榛果中挑选",
    "origin": "对应产地",
    "variety": "对应豆种",
    "process": "对应处理法与烘焙度",
    "title": "饮品全称",
    "specTitle": "${safeDrinkMode === 'pourover' ? '✦ 精品萃取参数 · EXTRACTION PARAMETERS' : '✦ 来杯式斜杠透明配料表 · SLASH INGREDIENTS'}",
    "spec": "用 / 隔开的5~6种真实0酒精原料，或精准萃取参数",
    "top": "前调风味",
    "mid": "中调风味",
    "fin": "尾韵回甘",
    "c1Title": "一豆三喝时第一杯名称",
    "c1Flavor": "第一杯风味简述",
    "c1Spec": "第一杯水温粉水比",
    "c2Title": "第二杯名称",
    "c2Flavor": "第二杯风味简述",
    "c2Spec": "第二杯浓缩与乳基底配比",
    "c3Title": "第三杯名称",
    "c3Flavor": "第三杯风味简述",
    "c3Spec": "第三杯0酒精配料",
    "order": "主理人三杯品饮顺序建议",
    "tip": "吧台出品与品鉴贴士"
  },
  "pastries": {
    "popular": {
      "cn": { "name": "大众经典中式甜品茶点", "tag": "口感标签", "reason": "搭配妙处" },
      "west": { "name": "大众经典西点烘焙", "tag": "口感标签", "reason": "搭配妙处" }
    },
    "niche": {
      "cn": { "name": "主理人私藏新中式雅点（0酒精）", "tag": "口感标签", "reason": "搭配妙处" },
      "west": { "name": "精品法式或日式西点", "tag": "口感标签", "reason": "搭配妙处" }
    }
  },
  "music": {
    "west": { "title": "真实西洋古典、印象派钢琴或Bossa Nova曲名", "artist": "作曲家/演奏家", "genre": "曲风意境标签", "action": "聆听小动作" },
    "cpop": { "title": "真实中国现代流行歌曲名", "artist": "华语歌手", "genre": "曲风意境标签", "action": "最佳聆听小动作" }
  }
}`;

  const userPrompt = `客人说：“${cleanText}”\n出品模式：${safeDrinkMode}（signature=连锁灵感特调单杯, pourover=精品手冲与冷萃, set=一豆三喝全套）\n豆子风味走向偏好：${safeFlavorPref}\n茶点档位：${safePastryTier}${isRebrew ? '\n（客人点了“换个思路”，请给出一套截然不同的创意风味与歌单！）' : ''}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: { responseMimeType: 'application/json', temperature: 0.9 }
        })
      }
    );

    if (!response.ok) throw new Error(`Gemini API HTTP ${response.status}`);
    const result = await response.json();
    const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const firstBrace = rawText.indexOf('{');
    const lastBrace = rawText.lastIndexOf('}');
    if (firstBrace < 0 || lastBrace < firstBrace) throw new Error('Gemini returned invalid JSON');
    const parsed = JSON.parse(rawText.slice(firstBrace, lastBrace + 1));
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(502).json({ error: 'Upstream AI failed', detail: err.message });
  }
}
