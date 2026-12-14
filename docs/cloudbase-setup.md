# CloudBase 环境与数据库初始化

对应 Issue：初始化项目与数据库（两个成员共享同一份测试库存，非成员无法访问）。

## 1. 创建云开发环境

1. 登录[云开发控制台](https://tcb.cloud.tencent.com/)（国内站），新建环境，开通「文档数据库」
2. 记下环境 ID，填入 `miniprogram/config.js` 的 `cloudbaseEnv`
3. 微信开发者工具打开本项目，确认「云开发」面板能看到该环境

## 2. 创建集合

推荐：在微信开发者工具中右键 `cloudfunctions/initDb` → 上传部署，然后在云函数面板里「本地调试/云端测试」调用一次，即可幂等创建以下全部集合（已存在的会跳过）。也可以在云开发控制台 → 数据库中手动创建：

| 集合 | 说明 |
|---|---|
| `members` | 成员白名单，文档 `_id` 建议用 openid，字段 `active: true` |
| `ingredients` | 共享食材库存：`name`、`quantity`、`suggestedEatDate`（建议食用日期）、`packageDate`（包装日期，单独记录）、`createdAt`、`updatedAt` |
| `recipes` | 我的菜谱 |
| `menu` | 今晚吃什么（今日菜单） |
| `wishlist` | 心愿清单（二期） |
| `calorie_logs` | 热量记录（二期） |
| `shopping_list` | 购物清单 |

## 3. 安全规则：仅成员可读写

`members` 集合本身设为「仅创建者可读写」（控制台默认即可，或仅管理员可写）。
其余业务集合统一使用自定义安全规则（控制台 → 数据库 → 集合 → 权限）：

```json
{
  "read": "auth.openid != null && get('db.collection(\"members\").where({ openid: auth.openid, active: true }).get()).data.length > 0",
  "write": "auth.openid != null && get('db.collection(\"members\").where({ openid: auth.openid, active: true }).get()).data.length > 0"
}
```

两个成员的 openid 由云函数或控制台写入 `members` 集合后，即可读写同一份数据；非成员 `auth.openid` 不在白名单中，读写都会被拒绝。

> 注意：新版环境中文档库由 PostgreSQL + pgdoc 插件承载（控制台「文档型数据库」页面会提示「由 PostgreSQL 及 pgdoc 插件支持」）。官方 CloudBase Skills 说明，pgdoc 模式下**自定义安全规则不生效**，只能使用四种基础权限（仅创建者可读写 / 所有用户可读 / 仅创建者可读写且所有人可读等）或在云函数中做校验。如果控制台里自定义规则保存后仍不生效，改用方案：业务集合设为「仅创建者可读写」，小程序端所有读写通过云函数代理并校验 `members` 白名单。

## 4. 验收

- 微信开发者工具中能正常编译运行小程序首页
- 两个成员账号各自在首页读到同一份 `ingredients` 测试数据，并能写入
- 非成员（未加入 `members` 白名单）读写均失败
