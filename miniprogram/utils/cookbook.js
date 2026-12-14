// Stable keys are stored in shared menus.
const dishes = [
  {
    key: 'ribs', title: '红烧排骨', category: '猪肉', method: '焖煮',
    keyword: '红烧排骨 焖煮 蘑菇 土豆', prep: 15, time: '50 分钟',
    ingredients: [
      { name: '排骨', quantity: '500克' },
      { name: '香菇', quantity: '6朵' },
      { name: '土豆', quantity: '2个' },
      { name: '生姜', quantity: '3片' },
      { name: '冰糖', quantity: '12克' },
      { name: '生抽', quantity: '2勺' },
      { name: '老抽', quantity: '1小勺' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '排骨冷水下锅，煮出浮沫后捞出沥干。土豆切滚刀块，香菇对半切。',
      '热油煸香姜片和排骨，加冰糖、生抽、老抽炒匀，加热水刚没过肉。',
      '盖盖小火焖 30 分钟，加土豆和香菇再焖 15 分钟。排骨熟透、土豆能扎透后开盖收汁。'
    ]
  },
  {
    key: 'belly', title: '梅菜扣肉', category: '猪肉', method: '蒸锅',
    keyword: '梅菜扣肉 蒸锅', prep: 35, time: '蒸 90 分钟',
    ingredients: [
      { name: '带皮五花肉', quantity: '600克' },
      { name: '梅干菜', quantity: '80克' },
      { name: '生姜', quantity: '4片' },
      { name: '生抽', quantity: '2勺' },
      { name: '老抽', quantity: '1勺' },
      { name: '白砂糖', quantity: '1小勺' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '梅干菜泡软洗净，挤干切碎。五花肉加姜煮约 25 分钟，捞出擦干。',
      '肉皮抹老抽晾干，少油小火将肉皮煎至金黄，注意防溅。稍凉后切厚片，拌生抽和糖。',
      '肉皮朝下排入深碗。用余油炒香梅菜，铺上压实。',
      '水开后隔水蒸 90 分钟，中途检查锅内水量。倒出汤汁，扣在盘里，汤汁煮浓淋回。'
    ]
  },
  {
    key: 'steam', title: '粤式蒸排骨', category: '猪肉', method: '蒸锅',
    keyword: '粤式蒸排骨 蒸锅 粤菜 豆豉', prep: 25, time: '蒸 18–22 分钟',
    ingredients: [
      { name: '排骨', quantity: '400克' },
      { name: '豆豉', quantity: '1勺' },
      { name: '大蒜', quantity: '3瓣' },
      { name: '淀粉', quantity: '1勺' },
      { name: '生抽', quantity: '1勺' },
      { name: '白砂糖', quantity: '半小勺' },
      { name: '食用油', quantity: '1小勺' }
    ],
    steps: [
      '选约 2 厘米的小排块，吸干表面水分，豆豉和蒜切碎。',
      '拌入生抽、糖、豆豉和蒜，加淀粉抓匀，最后拌油，冷藏腌 20 分钟。',
      '单层铺在浅盘，水开上锅大火蒸 18–22 分钟。最厚处离骨测温至少 71°C，较大块需延长。'
    ]
  },
  {
    key: 'pepper', title: '费大厨风味辣椒炒肉', category: '猪肉', method: '炒锅',
    keyword: '费大厨风味辣椒炒肉 白木耳 螺丝椒', prep: 35, time: '6 分钟',
    ingredients: [
      { name: '五花肉薄片', quantity: '150克' },
      { name: '猪里脊', quantity: '120克' },
      { name: '螺丝椒', quantity: '5根' },
      { name: '白木耳', quantity: '5克（干）' },
      { name: '大蒜', quantity: '3瓣' },
      { name: '豆豉', quantity: '1小勺' },
      { name: '生抽', quantity: '2勺' },
      { name: '蚝油', quantity: '1小勺' },
      { name: '淀粉', quantity: '1小勺' },
      { name: '食盐', quantity: '少许' }
    ],
    steps: [
      '干白木耳用凉水泡发约 20–30 分钟，剪去硬蒂，撕成小朵。沸水焯 2 分钟，充分沥干。',
      '里脊切薄片，用一半生抽和淀粉抓匀。螺丝椒斜切，干锅加一点盐煸至起虎皮，盛出。',
      '下五花肉片煸出油，放蒜和豆豉炒香，加入里脊快速划散。',
      '肉炒熟后倒回螺丝椒，加入白木耳，沿锅边淋剩余生抽和蚝油，大火快炒至入味。'
    ]
  },
  {
    key: 'hock', title: '啤酒红烧猪肘', category: '猪肉', method: '高压锅',
    keyword: '啤酒红烧猪肘 高压锅', prep: 20, time: '高压 30 分钟 · 完全自然泄压',
    ingredients: [
      { name: '猪肘', quantity: '800克' },
      { name: '啤酒', quantity: '330毫升' },
      { name: '生姜', quantity: '5片' },
      { name: '八角', quantity: '2颗' },
      { name: '冰糖', quantity: '15克' },
      { name: '生抽', quantity: '3勺' },
      { name: '老抽', quantity: '1勺' }
    ],
    steps: [
      '带皮猪肘请肉铺斩成大块，冷水下锅焯 5 分钟，捞出沥干。煎炒档煸香姜片和八角，下猪肘煎至皮面略黄。',
      '倒啤酒，开盖煮沸至泡沫散去，刮净锅底。加 250 毫升清水和生抽、老抽，确保达到最低液量。',
      '大块猪肘高压 30 分钟，自然泄压约 15–20 分钟，浮阀完全落下后再开盖。整只猪肘需另外调整时间。',
      '检查肉是否熟透软烂，仍硬则继续炖煮。加入冰糖，用煎炒档翻动收汁约 8 分钟，至肘皮裹满酱汁。'
    ],
    sources: ['https://www.pressurecookrecipes.com/braised-pork-hock-pressure-cooker/']
  },
  {
    key: 'gamjatang', title: '韩式猪脊骨汤', category: '猪肉', method: '高压锅',
    keyword: '韩式猪脊骨汤 土豆脊骨汤 高压锅', prep: 20, time: '高压 22 分钟 · 自然泄压至少 15 分钟',
    ingredients: [
      { name: '猪脊骨', quantity: '1千克' },
      { name: '土豆', quantity: '2个' },
      { name: '大白菜', quantity: '250克' },
      { name: '洋葱', quantity: '1个' },
      { name: '小葱', quantity: '3根' },
      { name: '生姜', quantity: '3片' },
      { name: '大蒜', quantity: '8瓣' },
      { name: '香叶', quantity: '1片' },
      { name: '生抽', quantity: '2小勺' },
      { name: '鱼露', quantity: '1勺' },
      { name: '韩式大酱', quantity: '1勺半' },
      { name: '韩式辣椒酱', quantity: '1勺半' },
      { name: '黑胡椒', quantity: '少许' },
      { name: '苏子粉', quantity: '1勺' },
      { name: '苏子叶', quantity: '5片' }
    ],
    steps: [
      '选带肉的猪脊骨，沸水焯 3–5 分钟，捞出沥干，洗净内锅。洋葱切四瓣，土豆切大块。',
      '锅内放猪脊骨、约 1.25 升清水、洋葱、葱白、姜、半份蒜、香叶、生抽、鱼露和韩式大酱，检查水位。',
      '高压 22 分钟，先自然泄压至少 15 分钟，继续等浮阀落下再开盖。',
      '将韩式辣椒酱、黑胡椒、另一半蒜末和苏子粉调匀，拌入汤里，开盖用煎炒档煮沸 4–5 分钟。',
      '下土豆，上面铺切段的大白菜，继续煮 8–15 分钟。确认土豆熟软、骨边肉软烂，撒葱绿和切丝的苏子叶。'
    ],
    sources: ['https://www.pressurecookrecipes.com/instant-pot-gamjatang/']
  },
  {
    key: 'tendon', title: '烧牛筋', category: '牛肉', method: '高压锅',
    keyword: '烧牛筋 高压锅', prep: 10, time: '高压 75 分钟 · 完全自然泄压',
    ingredients: [
      { name: '牛筋', quantity: '600克' },
      { name: '生姜', quantity: '4片' },
      { name: '八角', quantity: '1颗' },
      { name: '生抽', quantity: '2勺' },
      { name: '老抽', quantity: '1小勺' },
      { name: '冰糖', quantity: '10克' },
      { name: '小葱', quantity: '2根' }
    ],
    steps: [
      '生牛筋焯水后沥干，放入内锅，加姜和足量清水没过。',
      '高压 75 分钟，等待完全自然泄压。取出稍放凉，切成一口大小。',
      '留 300 毫升原汤，加八角、生抽、老抽和冰糖。放回牛筋开盖煮 15–20 分钟至挂汁，撒葱花。'
    ],
    sources: ['https://www.pressurecookrecipes.com/instant-pot-chinese-beef-stew/']
  },
  {
    key: 'beef', title: '红烧牛肉', category: '牛肉', method: '高压锅',
    keyword: '红烧牛肉 高压锅', prep: 15, time: '高压 32 分钟 · 自然泄压 15 分钟起',
    ingredients: [
      { name: '牛腩', quantity: '600克' },
      { name: '胡萝卜', quantity: '1根' },
      { name: '生姜', quantity: '4片' },
      { name: '八角', quantity: '2颗' },
      { name: '豆瓣酱', quantity: '1勺' },
      { name: '生抽', quantity: '2勺' },
      { name: '老抽', quantity: '1小勺' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '牛腩切 4 厘米块吸干。煎炒档热油，分批煎至两面焦黄，每面约 3 分钟。',
      '炒香姜、八角和豆瓣酱，倒 500 毫升热水，刮净锅底，加牛腩和酱油。',
      '高压 32 分钟，先自然泄压 15 分钟，继续等浮阀落下。',
      '开盖加入胡萝卜块，煎炒档煮约 12 分钟，至软烂收汁。'
    ],
    sources: ['https://www.pressurecookrecipes.com/instant-pot-chinese-beef-stew/']
  },
  {
    key: 'shank', title: '卤牛腱子肉', category: '牛肉', method: '高压锅',
    keyword: '卤牛腱子肉 高压锅', prep: 15, time: '高压 35 分钟 · 完全自然泄压',
    ingredients: [
      { name: '牛腱子肉', quantity: '800克' },
      { name: '生姜', quantity: '4片' },
      { name: '小葱', quantity: '2根' },
      { name: '八角', quantity: '2颗' },
      { name: '桂皮', quantity: '1段' },
      { name: '香叶', quantity: '2片' },
      { name: '生抽', quantity: '80毫升' },
      { name: '老抽', quantity: '1勺' },
      { name: '冰糖', quantity: '15克' }
    ],
    steps: [
      '牛腱切成两段，冷水焯透去浮沫，捞出沥干。',
      '锅里加入约 800 毫升水、葱姜、香料、酱油和冰糖，煮开，下牛腱。',
      '高压 35 分钟，等完全自然泄压，开盖检查中心熟度。',
      '连少量卤汁分装到浅盒，及时冷藏。冷透后逆纹切片，淋煮开的卤汁。'
    ],
    sources: ['https://www.pressurecookrecipes.com/chinese-braised-beef-shank/']
  },
  {
    key: 'strips', title: '彩椒牛肉丝', category: '牛肉', method: '炒锅',
    keyword: '彩椒牛肉丝 炒锅', prep: 15, time: '5 分钟',
    ingredients: [
      { name: '牛肉丝', quantity: '250克' },
      { name: '彩椒', quantity: '2个' },
      { name: '淀粉', quantity: '1勺' },
      { name: '生抽', quantity: '1勺' },
      { name: '蚝油', quantity: '1勺' },
      { name: '食用油', quantity: '2勺' },
      { name: '黑胡椒', quantity: '少许' }
    ],
    steps: [
      '牛肉丝加生抽、淀粉、少量水抓匀，拌少许油冷藏腌 10 分钟。彩椒切丝。',
      '热锅下油，摊开牛肉快速翻炒至变色，盛出。',
      '彩椒炒约 1 分钟，牛肉回锅，加蚝油和黑胡椒，炒熟即盛。'
    ]
  },
  {
    key: 'soup', title: '走地鸡汤', category: '鸡肉', method: '高压锅',
    keyword: '走地鸡汤 高压锅', prep: 15, time: '高压 45 分钟 · 自然泄压至少 30 分钟',
    ingredients: [
      { name: '走地鸡', quantity: '半只' },
      { name: '生姜', quantity: '5片' },
      { name: '小葱', quantity: '2根' },
      { name: '食盐', quantity: '适量' }
    ],
    steps: [
      '走地鸡斩大块，冷水焯去浮沫，捞出。用鸡骨清汤的时间来炖切块走地鸡。',
      '放入鸡块、姜片和葱结，加约 1.5 升水，按锅容量控制水位。',
      '高压 45 分钟，关火后至少自然泄压 30 分钟，等浮阀完全落下再开盖。',
      '撇油，确认鸡肉熟透，最后加盐。喜欢清汤可以滤去葱姜。'
    ],
    sources: ['https://thewoksoflife.com/instant-pot-chinese-chicken-broth/']
  },
  {
    key: 'drum', title: '红烧鸡腿', category: '鸡肉', method: '焖煮',
    keyword: '红烧鸡腿 焖煮', prep: 10, time: '30 分钟',
    ingredients: [
      { name: '鸡腿', quantity: '4只' },
      { name: '生姜', quantity: '4片' },
      { name: '小葱', quantity: '2根' },
      { name: '生抽', quantity: '2勺' },
      { name: '老抽', quantity: '1小勺' },
      { name: '冰糖', quantity: '10克' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '鸡小腿擦干，厚处划两刀。热油煎至表皮金黄。',
      '加葱姜、生抽、老抽和冰糖，倒热水至鸡腿大半高，盖盖中小火煮 22 分钟。',
      '中途翻一次面。确认厚处熟透，开大火翻动收汁约 5 分钟。'
    ]
  },
  {
    key: 'roast', title: '奥尔良烤鸡腿', category: '鸡肉', method: '烤箱',
    keyword: '奥尔良烤鸡腿 烤箱', prep: 10, time: '冷藏腌 2 小时 · 烤约 35 分钟',
    ingredients: [
      { name: '鸡腿', quantity: '4只' },
      { name: '奥尔良腌料', quantity: '30克' },
      { name: '食用油', quantity: '1小勺' }
    ],
    steps: [
      '鸡小腿擦干，厚处划两刀。腌料按包装比例加水调匀，抹匀后冷藏至少 2 小时。',
      '烤箱预热至 400°F。鸡腿薄刷油，铺上烤架，下面放接油盘。',
      '烤 20 分钟翻面，续烤 12–18 分钟，测温确认熟透，静置 5 分钟。'
    ]
  },
  {
    key: 'curry', title: '咖喱土豆鸡腿肉', category: '鸡肉', method: '炖锅',
    keyword: '咖喱土豆鸡腿肉 炖锅', prep: 12, time: '25 分钟',
    ingredients: [
      { name: '鸡腿肉', quantity: '350克' },
      { name: '土豆', quantity: '2个' },
      { name: '胡萝卜', quantity: '1根' },
      { name: '洋葱', quantity: '半个' },
      { name: '咖喱块', quantity: '40克' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '鸡腿肉和蔬菜切块，热油炒软洋葱，下鸡肉煎至表面微黄。',
      '加土豆、胡萝卜和 450 毫升热水，煮开后中火炖 15 分钟。',
      '关火放咖喱块，搅至融化。小火搅拌煮 5 分钟左右，确认鸡肉熟透。'
    ]
  },
  {
    key: 'wings', title: '干辣椒可乐鸡翅', category: '鸡肉', method: '空气炸锅',
    keyword: '干辣椒可乐鸡翅 空气炸锅 干辣椒', prep: 10, time: '360°F 24 分钟 · 390°F 6 分钟',
    ingredients: [
      { name: '鸡翅', quantity: '8只' },
      { name: '可乐', quantity: '150毫升' },
      { name: '干辣椒', quantity: '3根' },
      { name: '生抽', quantity: '1勺' },
      { name: '食用油', quantity: '1小勺' },
      { name: '食盐', quantity: '少许' }
    ],
    steps: [
      '用解冻的鸡中翅，吸干表面，薄抹油盐，单层排入炸篮。',
      '360°F 炸 12 分钟，翻面再炸 12 分钟。调到 390°F 再炸约 6 分钟，中途翻面。',
      '另用小锅将可乐、干辣椒和生抽煮开，中火收成薄糖浆。',
      '翅中最厚处避骨测到 165°F 后取出，趁热裹汁。含糖酱汁留到最后可避免焦黑。'
    ],
    sources: ['https://www.wellplated.com/air-fryer-chicken-wings/']
  },
  {
    key: 'cola', title: '干辣椒可乐鸡腿', category: '鸡肉', method: '空气炸锅',
    keyword: '干辣椒可乐鸡腿 空气炸锅 干辣椒 琵琶腿', prep: 10, time: '400°F 约 18 分钟 · 静置 5 分钟',
    ingredients: [
      { name: '鸡腿', quantity: '4只' },
      { name: '可乐', quantity: '200毫升' },
      { name: '干辣椒', quantity: '4根' },
      { name: '生抽', quantity: '1勺' },
      { name: '食用油', quantity: '1小勺' },
      { name: '食盐', quantity: '少许' }
    ],
    steps: [
      '空气炸锅预热至 400°F。鸡小腿完全解冻擦干，拌油盐，单层留空隙。',
      '400°F 炸 10 分钟，翻面再炸 8 分钟。最厚处避骨测到 165°F，未达标每次加 2 分钟再测。',
      '另锅煮开可乐、干辣椒和生抽，收至能挂勺。鸡腿静置 5 分钟后拌汁。'
    ],
    sources: ['https://www.wellplated.com/air-fryer-chicken-legs/']
  },
  {
    key: 'spicy', title: '香辣掌中宝', category: '鸡肉', method: '炒锅',
    keyword: '香辣掌中宝 炒锅', prep: 20, time: '10 分钟',
    ingredients: [
      { name: '掌中宝', quantity: '300克' },
      { name: '干辣椒', quantity: '8根' },
      { name: '花椒', quantity: '1小勺' },
      { name: '大蒜', quantity: '3瓣' },
      { name: '生抽', quantity: '1勺' },
      { name: '淀粉', quantity: '1勺' },
      { name: '食用油', quantity: '2勺' },
      { name: '白芝麻', quantity: '1小勺' }
    ],
    steps: [
      '掌中宝沥干，用生抽和淀粉抓匀，冷藏腌 15 分钟。干辣椒剪段。',
      '热锅下油，中火将掌中宝摊开煎 6–8 分钟，翻动至熟透金黄，盛出。',
      '余油小火炒香蒜、花椒和辣椒段，倒回掌中宝大火翻匀，撒芝麻。'
    ]
  },
  {
    key: 'garlic', title: '蒜香口蘑鸡', category: '鸡肉', method: '煎锅',
    keyword: '蒜香口蘑鸡 煎锅', prep: 10, time: '15 分钟',
    ingredients: [
      { name: '鸡腿肉', quantity: '300克' },
      { name: '口蘑', quantity: '10朵' },
      { name: '大蒜', quantity: '6瓣' },
      { name: '黄油', quantity: '10克' },
      { name: '生抽', quantity: '1勺' },
      { name: '黑胡椒', quantity: '少许' }
    ],
    steps: [
      '鸡腿肉切块拌生抽和黑胡椒，口蘑对半切，蒜切末。',
      '鸡皮朝下中火煎出油，翻面再煎约 4 分钟。推到一边，下口蘑煎至金黄。',
      '加黄油和蒜末，小火炒香，拌匀并确认鸡肉熟透。'
    ]
  },
  {
    key: 'napa', title: '娃娃菜豆腐汤', category: '青菜', method: '汤锅',
    keyword: '娃娃菜豆腐汤 汤锅', prep: 5, time: '12 分钟',
    ingredients: [
      { name: '娃娃菜', quantity: '1棵' },
      { name: '豆腐', quantity: '250克' },
      { name: '生姜', quantity: '2片' },
      { name: '小葱', quantity: '1根' },
      { name: '食盐', quantity: '少许' },
      { name: '芝麻油', quantity: '少许' }
    ],
    steps: [
      '豆腐切小块，娃娃菜切条，菜帮与叶子分开。',
      '锅中加姜和 700 毫升水，煮开后放豆腐、菜帮，小火煮 8 分钟。',
      '加菜叶再煮 3 分钟，放盐、葱花和芝麻油。'
    ]
  },
  {
    key: 'egg', title: '番茄鸡蛋', category: '青菜', method: '炒锅',
    keyword: '番茄鸡蛋 炒锅 番茄炒蛋', prep: 5, time: '6 分钟',
    ingredients: [
      { name: '番茄', quantity: '2个' },
      { name: '鸡蛋', quantity: '3个' },
      { name: '小葱', quantity: '1根' },
      { name: '食盐', quantity: '少许' },
      { name: '白砂糖', quantity: '半小勺' },
      { name: '食用油', quantity: '2勺' }
    ],
    steps: [
      '番茄切块，鸡蛋加少许盐打散，葱切花。',
      '热油下蛋液，大块推炒至凝固，盛出。',
      '余油炒番茄，加糖和盐，压出汤汁。倒回鸡蛋，翻至蛋液完全凝固，撒葱花。'
    ]
  },
  {
    key: 'cabbage', title: '炝炒高丽菜', category: '青菜', method: '炒锅',
    keyword: '炝炒高丽菜 炒锅', prep: 8, time: '4 分钟',
    ingredients: [
      { name: '高丽菜', quantity: '半颗' },
      { name: '干辣椒', quantity: '4根' },
      { name: '大蒜', quantity: '3瓣' },
      { name: '花椒', quantity: '少许' },
      { name: '醋', quantity: '1小勺' },
      { name: '生抽', quantity: '1勺' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '高丽菜去粗梗，手撕成片，洗净彻底沥干。',
      '小火用油炒香花椒、蒜片和干辣椒段，注意别炒黑。',
      '转大火下菜，炒至边缘微焦。沿锅边淋生抽和醋，翻匀出锅。'
    ]
  },
  {
    key: 'lettuce', title: '豆豉油麦菜', category: '青菜', method: '炒锅',
    keyword: '豆豉油麦菜 炒锅', prep: 6, time: '4 分钟',
    ingredients: [
      { name: '油麦菜', quantity: '2棵' },
      { name: '豆豉', quantity: '1勺' },
      { name: '大蒜', quantity: '3瓣' },
      { name: '蚝油', quantity: '1小勺' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '油麦菜洗净切段，较硬的梗单放。豆豉略切碎，蒜拍碎。',
      '小火用油炒香蒜和豆豉，转大火下梗炒 30 秒。',
      '下菜叶翻至刚软，放蚝油炒匀。先尝咸淡再决定是否调味。'
    ]
  },
  {
    key: 'water', title: '蒜蓉空心菜', category: '青菜', method: '炒锅',
    keyword: '蒜蓉空心菜 炒锅', prep: 8, time: '3 分钟',
    ingredients: [
      { name: '空心菜', quantity: '350克' },
      { name: '大蒜', quantity: '5瓣' },
      { name: '食盐', quantity: '少许' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '去掉老梗，洗净切段，梗叶分开，大蒜剁碎。',
      '热油下半份蒜末，随即放菜梗大火炒约 1 分钟。',
      '加入菜叶和剩余蒜末，炒至断生后放盐，马上装盘。'
    ]
  },
  {
    key: 'baby', title: '炒娃娃菜', category: '青菜', method: '炒锅',
    keyword: '炒娃娃菜 炒锅', prep: 5, time: '5 分钟',
    ingredients: [
      { name: '娃娃菜', quantity: '2棵' },
      { name: '大蒜', quantity: '3瓣' },
      { name: '干辣椒', quantity: '2根' },
      { name: '生抽', quantity: '1勺' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '娃娃菜沿长边切条，菜帮和菜叶分开放。',
      '热油炒香蒜片、干辣椒，下菜帮翻炒约 2 分钟。',
      '加入菜叶，淋一点水，翻炒至软，沿锅边淋生抽炒匀。'
    ]
  },
  {
    key: 'greens', title: '炒小白菜', category: '青菜', method: '炒锅',
    keyword: '炒小白菜 炒锅', prep: 6, time: '4 分钟',
    ingredients: [
      { name: '小白菜', quantity: '350克' },
      { name: '大蒜', quantity: '3瓣' },
      { name: '食盐', quantity: '少许' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '小白菜拆开洗净，较厚的梗纵切，沥去水分。',
      '热油下拍碎的蒜，放菜梗大火翻炒约 1 分钟。',
      '放菜叶和一勺水，炒至梗熟叶软，撒盐翻匀。'
    ]
  },
  {
    key: 'mung', title: '绿豆汤', category: '甜品', method: '高压锅',
    keyword: '绿豆汤 高压锅', prep: 5, time: '高压 5 分钟 · 自然泄压至少 10 分钟',
    ingredients: [
      { name: '绿豆', quantity: '150克' },
      { name: '冰糖', quantity: '35克' }
    ],
    steps: [
      '挑去坏豆，洗净免泡。将绿豆和 1.2 升水放入锅内，先不加糖。',
      '按整粒绿豆的时间，高压 5 分钟。自然泄压至少 10 分钟，继续等到压力完全释放。',
      '加冰糖开盖煮至融化。喜欢开花起沙的口感，再小火煮 10–20 分钟，适量补热水。'
    ],
    sources: ['https://minimalistbaker.com/instant-pot-mung-beans-tender-fast-no-soaking/',
      'https://thewoksoflife.com/mung-bean-soup/']
  },
  {
    key: 'red', title: '红豆汤', category: '甜品', method: '高压锅',
    keyword: '红豆汤 高压锅', prep: 5, time: '高压 30 分钟 · 自然泄压至少 20 分钟',
    ingredients: [
      { name: '红豆', quantity: '200克' },
      { name: '陈皮', quantity: '1小片' },
      { name: '冰糖', quantity: '50克' }
    ],
    steps: [
      '用赤小豆，洗净免泡，陈皮泡软刮去白瓤。',
      '红豆、陈皮和 1.5 升水入锅，高压 30 分钟。自然泄压至少 20 分钟，等压力完全释放。',
      '取出陈皮，加冰糖，开盖煮 15–20 分钟。边搅边压碎部分红豆，煮到喜欢的浓度。'
    ],
    sources: ['https://www.pressurecookrecipes.com/instant-pot-red-bean-soup/']
  },
  {
    key: 'prawn', title: '啤酒红烧基围虾', category: '海鲜', method: '炒锅',
    keyword: '啤酒红烧基围虾 炒锅 啤酒', prep: 10, time: '8 分钟',
    ingredients: [
      { name: '基围虾', quantity: '400克' },
      { name: '啤酒', quantity: '150毫升' },
      { name: '生姜', quantity: '3片' },
      { name: '大蒜', quantity: '3瓣' },
      { name: '生抽', quantity: '1勺' },
      { name: '白砂糖', quantity: '1小勺' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '剪去虾须，挑出虾线，吸干水。热油炒香姜蒜。',
      '下虾翻炒至变色，加啤酒、生抽和白砂糖，大火煮开。',
      '中火煮 3–5 分钟至虾肉完全不透明，盛出虾，大火收汁后淋上。'
    ]
  },
  {
    key: 'shrimp', title: '虾仁炒蛋', category: '海鲜', method: '炒锅',
    keyword: '虾仁炒蛋 炒锅', prep: 10, time: '5 分钟',
    ingredients: [
      { name: '虾仁', quantity: '180克' },
      { name: '鸡蛋', quantity: '4个' },
      { name: '小葱', quantity: '1根' },
      { name: '淀粉', quantity: '1小勺' },
      { name: '食盐', quantity: '少许' },
      { name: '食用油', quantity: '1勺' }
    ],
    steps: [
      '虾仁去虾线擦干，用盐和淀粉抓匀。蛋液拌入葱花。',
      '热锅下油，虾仁炒至中心不透明，转小火。',
      '淋蛋液，用铲子从外往里推，炒到蛋液完全凝固。'
    ]
  },
  {
    key: 'milk', title: '黑糖珍珠牛奶', category: '饮品', method: '奶锅',
    keyword: '黑糖珍珠牛奶 奶锅', prep: 5, time: '约 30 分钟',
    ingredients: [
      { name: '珍珠粉圆', quantity: '80克' },
      { name: '黑糖', quantity: '40克' },
      { name: '牛奶', quantity: '400毫升' }
    ],
    steps: [
      '选普通干粉圆。足量水煮沸后加入粉圆，搅开防粘。',
      '参考包装时间煮透并焖软，普通粉圆约煮 15 分钟再焖 10 分钟，沥干。',
      '黑糖加 60 毫升水煮化，下粉圆小火煮 3–5 分钟至挂汁。分杯稍凉后加牛奶。'
    ]
  },
  {
    key: 'grape', title: '青提养乐多', category: '饮品', method: '冷饮',
    keyword: '青提养乐多 冷饮', prep: 5, time: '调制 2 分钟',
    ingredients: [
      { name: '青提', quantity: '200克' },
      { name: '养乐多', quantity: '2瓶' },
      { name: '青柠', quantity: '半个' },
      { name: '冰块', quantity: '适量' }
    ],
    steps: [
      '青提彻底洗净去籽，留几颗切半装饰。',
      '剩余青提分杯捣出汁，挤少许青柠汁。',
      '加入冰块与青提，分别倒入一瓶冷藏养乐多，轻轻搅匀。'
    ]
  },
  {
    key: 'taro', title: '芋圆红豆沙', category: '甜品', method: '高压锅',
    keyword: '芋圆红豆沙 高压锅', prep: 5, time: '高压 30 分钟 · 自然泄压至少 20 分钟',
    ingredients: [
      { name: '红豆', quantity: '150克' },
      { name: '芋圆', quantity: '180克' },
      { name: '冰糖', quantity: '40克' },
      { name: '牛奶', quantity: '100毫升' }
    ],
    steps: [
      '洗净赤小豆，加 1.1 升水，高压 30 分钟，自然泄压至少 20 分钟，等压力完全释放。',
      '加冰糖，开盖压碎部分红豆，搅煮 15–20 分钟至起沙。',
      '另锅水开下芋圆，按包装煮熟，通常浮起后再煮 2–3 分钟。沥干，盛入红豆沙，加牛奶。'
    ],
    sources: ['https://www.pressurecookrecipes.com/instant-pot-red-bean-soup/']
  },
  {
    key: 'rice', title: '蛋炒饭', category: '主食', method: '炒锅',
    keyword: '蛋炒饭 炒锅', prep: 5, time: '6 分钟',
    ingredients: [
      { name: '米饭', quantity: '2碗' },
      { name: '鸡蛋', quantity: '3个' },
      { name: '小葱', quantity: '2根' },
      { name: '胡萝卜', quantity: '半根' },
      { name: '食盐', quantity: '少许' },
      { name: '食用油', quantity: '2勺' }
    ],
    steps: [
      '用刚煮好稍晾的米饭或及时冷藏的熟饭，拨散。胡萝卜切细丁，葱切花。',
      '热油炒散鸡蛋，推到一旁，炒熟胡萝卜丁。',
      '下米饭大火压散翻炒，炒至中心热透，撒盐和葱花翻匀。'
    ]
  },
  {
    key: 'noodle', title: '炒河粉', category: '主食', method: '炒锅',
    keyword: '炒河粉 炒锅 干炒牛河', prep: 12, time: '6 分钟',
    ingredients: [
      { name: '河粉', quantity: '400克' },
      { name: '牛肉丝', quantity: '150克' },
      { name: '豆芽', quantity: '100克' },
      { name: '韭菜', quantity: '1把' },
      { name: '生抽', quantity: '2勺' },
      { name: '老抽', quantity: '1小勺' },
      { name: '淀粉', quantity: '1小勺' },
      { name: '食用油', quantity: '2勺' }
    ],
    steps: [
      '鲜河粉轻轻拆散，韭菜切段，豆芽洗净沥干。牛肉丝用淀粉和一半生抽抓匀。',
      '热油快速炒熟牛肉丝盛出，余油大火炒豆芽至熟。',
      '下河粉，用筷子挑松，沿锅边淋生抽和老抽。放回牛肉，加韭菜，炒匀热透。'
    ]
  }
];

module.exports = dishes.map((dish) => ({
  ...dish,
  _id: 'builtin-' + dish.key,
  image: '/assets/dishes/' + dish.key + '.png',
  searchLink: 'https://www.xiaohongshu.com/search_result?keyword=' + encodeURIComponent(dish.keyword) + '&type=51'
}));
