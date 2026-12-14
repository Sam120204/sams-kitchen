# 双人厨房 — 全量功能与 UI 设计

## 1. 信息架构（tabBar 五个入口）

| tab | 页面 | 说明 |
|---|---|---|
| 库存 | `pages/index/index` | 共享食材库存 + 食用倒计时（已完成 #3） |
| 菜谱 | `pages/recipes/index` | 我的菜谱列表 + 试做笔记（#6） |
| 今晚吃什么 | `pages/menu/index` | 按库存匹配菜谱、两人选菜同步（#4） |
| 心愿单 | `pages/wishlist/index` | 想吃/想学的菜，与今晚菜单分开（二期） |
| 记录 | `pages/calories/index` | 按餐热量记录（二期） |

食材编辑页 `pages/ingredient/edit`、菜谱编辑页 `pages/recipes/edit`、拍照识别页 `pages/camera/index` 为二级页。

## 2. 功能清单

### 第一版（已规划 Issue #2–#6）
- 初始化项目与数据库（#2，PR #7）
- 共享库存与食用倒计时（#3，PR #8）
- 菜谱与试做笔记（#6）
- 根据库存选今晚的菜（#4）
- 拍照识别食材（#5）

### 二期（心愿清单 / 热量记录，项目文档原定二期）
- 共享心愿清单：随时添加想吃/想学的菜，与今晚菜单分开管理
- 热量记录：按餐记录吃了什么、吃多少、估算热量

### 新增的有用功能（建议三期）
- **购物清单**：从今晚菜单/心愿单的缺失食材一键生成；买完勾掉，可关联拍照录入
- **库存统计**：本周新增/消耗/浪费（过期未吃）统计，简单图表
- **过期提醒**：超过建议日期的食材首页置顶 + 微信订阅消息提醒
- **菜谱标签**：分类（汤/炒/主食/快手…）、难度、耗时，便于筛选
- **今晚菜单分享**：生成分享卡片，或订阅消息通知对方今晚吃什么

## 3. 数据模型（CloudBase 文档数据库）

- `members`：成员白名单（`openid`、`active`）
- `ingredients`：`name`、`quantity`、`suggestedEatDate`、`packageDate`、`createdAt`、`updatedAt`
- `recipes`：`title`、`tags[]`、`ingredients[] {name, quantity}`、`seasonings`、`steps`、`notes`（试做心得）、`refLink`（小红书链接）、`createdAt`、`updatedAt`
- `menu`：`date`、`items[] {recipeId, title, pickedBy[]}`，两人选菜结果同步
- `wishlist`：`title`、`refLink`、`note`、`createdBy`、`createdAt`
- `calorie_logs`：`date`、`meal`（早/午/晚/加餐）、`food`、`amount`、`calories`、`createdBy`
- `shopping_list`：`name`、`quantity`、`checked`、`createdAt`

安全规则：除 `members` 外所有集合统一「仅成员可读写」（见 docs/cloudbase-setup.md）。

## 4. UI 设计规范

- 风格：克制的灰阶 + 单一主色 — 页面底 `#f7f7f5`、卡片白底圆角 16rpx、主文字 `#1f2329`、次文字 `#86909c`、唯一强调色绿 `#07c160`（主按钮/tab 选中/「现在能做」）；其余徽标一律中性灰 `#f2f3f5`/`#4e5969`，「用掉优先食材」用深色 chip `#1f2329`，不使用多色
- tabBar：纯文字五个 tab（库存/菜谱/今晚吃什么/心愿单/记录），选中态主色绿
- 卡片：库存卡片显示名称+数量+倒计时文字+包装日期；菜谱卡片显示标题+标签+「现在能做/还缺 N 样」徽标
- 交互：列表下拉刷新、编辑页保存/删除按钮、删除二次确认弹窗
