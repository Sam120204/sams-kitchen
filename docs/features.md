# Sam 的厨房

## 入口

首页为「做饭」，另一个标签是「冰箱」。冰箱支持贴纸层架与列表两种视图，点食材进入编辑页。可以手动添加、拍照识别，或进入购物清单。做饭页可以选今晚菜单、看菜谱本，也保留了心愿单与饮食记录。

## 食材和提醒

- `miniprogram/utils/foods.js` 记录 161 种食材的贴纸、名称与别名。贴纸可模糊匹配，库存与储存建议只认明确名称和别名。换贴纸不影响匹配。
- `miniprogram/utils/storage.js` 参考 [USDA FoodKeeper 数据目录](https://catalog.data.gov/dataset/fsis-foodkeeper-data) 和 [2021 年工作簿副本](https://github.com/BrandonChenze/FoodKeeperResearch/blob/7d850ded066bed3e791f77e27963db9229c31773/datasets/FoodKeeper-Data.xls)。通常取推荐范围下限，每月折算 30 天。部分中式食材按同类食材近似，部分切块和熟饭采用更早的检查日。
- 按购买日和存放位置计算本地日历日期。以新购、未开封、持续妥善储存为前提。干豆按未泡发计算。冷藏不高于 4°C，冷冻不高于 −18°C。冷冻期限主要反映品质。估算只用于提醒，不能保证食用安全。优先遵循包装及开封说明。无合适估算时手选日期。
- 旧记录缺少购买日时用创建日预填，保留原有提醒日。切换到建议模式后再重算。拍照添加可逐项调整或统一选日。
- 数量可以保留原有文字。使用加减和总价时请填数字加单位，例如「2 盒」。价格按输入的数量单位计算，金额用 $ 显示，不做汇率换算。

## 菜谱和菜单

- `miniprogram/utils/cookbook.js` 内置 34 道中文菜谱，使用稳定的 `builtin-` 前缀 ID，随小程序发布。无需重新运行初始化函数。内置菜谱可离线浏览。「自写」在分类和菜谱列表末尾。
- 高压锅和空气炸锅的时间参考链接随菜谱保存。啤酒红烧猪肘、韩式猪脊骨汤、走地鸡汤、烧牛筋、豆汤及可乐风味做法均有改编。高压时间不含升压或泄压时间。空气炸锅按华氏度显示，鸡肉中心需达到 165°F（74°C）。
- 小红书入口复制各菜的搜索链接。在详情页可粘贴并保存个人笔记链接，按菜谱 ID 保存在当前设备，清空后保存可移除。自写菜谱的参考链接保存在个人菜谱里。
- 「做饭」只安排晚餐。相同版本在同一本地日期给出相同的默认搭配，工作日以快手菜为主，周末轮换慢炖、蒸烤等菜式。白米饭固定每人一碗，单独显示，不占选菜名额，也不加入采购清单。
- 「换一桌」换整套推荐，「换一道」只替换对应的菜。「自己选菜」可添加或移除，点「选好了」才生效。默认推荐不写数据库。只有主动生成购物清单时才对比库存，并按食材别名去重。
- 首页右上角转发小程序使用「Sam 的厨房」通用封面，打开做饭首页，不携带个人菜单。
- 「分享晚餐」发送当天的微信小程序卡片。封面展示前两道菜和白米饭，更多菜品可在打开后查看。封面生成失败时使用通用封面。接收者可以保留自己的菜单，或确认采用分享的搭配。只传递内置菜品标识和自写菜名。自写菜的步骤、采购信息和个人笔记不随卡片传递。分享当日有效，后续修改需重新分享。

## 启动与缓存

- 当天菜单从本机立即展示，首次使用也能看到内置推荐。换菜先保存本机，云端写入失败时保留当日选择，恢复网络、重进页面或下拉刷新时重试。跨天只展示新一天的晚餐。
- 冰箱、自写菜谱列表、心愿单、购物清单和饮食记录先读取上次缓存，后台刷新。饮食记录按所选日期识别缓存。缓存只保留各列表的最近一次结果。
- 菜单集合按日期查询当前账号最新记录。新增时由数据库生成文档编号，兼容旧版用日期作编号的记录。

## 云开发数据

单人模式使用私有集合。双人共享需要服务端校验成员，详见 [云开发配置](cloudbase-setup.md)。

| 集合 | 字段 |
| --- | --- |
| members | openid、active |
| ingredients | name、quantity、suggestedEatDate、packageDate、createdAt、updatedAt，新增可选的 purchaseDate、location、automatic、stickerKey、unitPrice |
| recipes | title、tags、ingredients（name 和 quantity）、seasonings、steps、notes、refLink、createdAt、updatedAt |
| menu | date、items（recipeId 和 title）、updatedAt |
| wishlist | title、refLink、note、createdBy、createdAt |
| calorie_logs | date、meal、food、amount、calories、createdBy |
| shopping_list | name、quantity、checked、createdAt |

## 检查

在项目根目录执行 `node --test tests/kitchen.test.js`。测试使用模拟数据库，不读写云端。
