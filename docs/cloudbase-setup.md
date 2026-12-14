# 微信小程序与云开发

## 当前连接方式

小程序在 `miniprogram/app.js` 中用 `wx.cloud.init` 指定 `miniprogram/config.js` 的环境 ID。当前环境使用 PostgreSQL 的文档插件 pgdoc，由[腾讯云控制台](https://tcb.cloud.tencent.com/dev)管理。微信开发者工具的云开发面板可能显示空列表或提示购买新环境，仍可通过 `wx.cloud.database()` 直接读写现有集合。详见[腾讯云的小程序 PG 环境说明](https://docs.cloudbase.net/quick-start/pg-in-miniprogram)。

1. 在微信开发者工具中导入项目，使用本地配置中的正式小程序 AppID。仓库里的游客配置无法验证云端。
2. 核对[腾讯云账号中心](https://console.cloud.tencent.com/developer)的微信公众平台登录方式与小程序关联，确认使用的是创建环境的腾讯云账号。
3. 在腾讯云「文档型数据库 → 集合管理」检查下表。已有完整集合时无需再次初始化。
4. 重新编译，切到「冰箱」，添加一条测试食材，返回冰箱核对数量。重新进入并修改存放位置，验证回读和提醒日，再清理该测试项。做饭页应直接显示今晚菜单。默认推荐在本地生成，验证菜单写入时需主动换菜，再检查本人当日的 menu 记录。

## 集合与权限

| 集合 | 用途 | 当前客户端权限 |
| --- | --- | --- |
| members | 成员白名单 | 无权限，仅管理员维护 |
| ingredients | 食材库存 | 仅创建者可读写 |
| recipes | 自写菜谱 | 仅创建者可读写 |
| menu | 当天菜单 | 仅创建者可读写 |
| wishlist | 心愿单 | 仅创建者可读写 |
| calorie_logs | 饮食记录 | 仅创建者可读写 |
| shopping_list | 购物清单 | 仅创建者可读写 |

当前配置隔离不同账号的数据。pgdoc 仅支持集合级基础权限，创建 members 集合不会自动开启共享。微信分享只传递一份当日菜单，接收者确认后保存到自己的账号。实现两人实时共享时需在服务端校验可信微信身份和 members 的 active 状态，按家庭隔离数据并让客户端通过受控接口读写。不要将集合开放给所有用户。

## 云函数

- `initDb` 用于初始化新环境。它会分别报告各集合创建结果。遇到连接错误或权限不足时 `ok` 为 `false`。建完后仍需在控制台检查集合权限。不要向普通客户端开放初始化函数。
- PG 环境的云函数使用[支持 PG 的微信服务端 SDK](https://docs.cloudbase.net/error-code/SDK_UPGRADE_REQUIRED)，本项目固定为 `5.0.1-beta.2`。在云端使用运行时提供的环境变量。请用支持依赖要求的 Node.js 版本，建议 22 或更新版本。
- 拍照识别另需云存储及部署 `recognizeIngredients`，并配置模型与调用权限。数据库连通不代表这些能力已开通。
