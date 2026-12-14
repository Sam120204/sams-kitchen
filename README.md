# Sam 的厨房（sams-kitchen）

微信小程序，提供食材库存、储存提醒、今晚菜单和家常菜谱。

## 开发环境

- [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)：创建并运行小程序
- Node.js：用于安装 skills

## 运行小程序

1. 微信开发者工具导入项目根目录（`project.config.json` 所在目录）
2. 按 [docs/cloudbase-setup.md](docs/cloudbase-setup.md) 核对已有环境与 `miniprogram/config.js` 中的环境 ID
3. 使用正式小程序 AppID 编译运行，首页为「做饭」，每天默认推荐两道菜和白米饭

## 安装 Skills

在项目根目录执行：

```bash
npx skills add tencentcloudbase/cloudbase-skills -y   # CloudBase（微信云开发）官方 skill
npx skills add addyosmani/agent-skills -y -s '*'      # 通用工程实践 skills
npx skills add anthropics/skills -y -s frontend-design  # 前端界面设计 skill
```

已安装的 skills 位于 `.agents/skills/`，版本锁定在 `skills-lock.json`（随项目提交）。
新环境克隆后执行 `npx skills install` 即可按锁定版本恢复。

## CloudBase（微信云开发）配置

连接与权限说明见 [云开发配置](docs/cloudbase-setup.md)。可以通过微信分享当天晚餐。个人数据按账号隔离，跨账号实时同步还需服务端成员校验。

## CloudBase MCP

按需接入，不作为第一版前置条件。参考 [CloudBase AI 工具文档](https://docs.cloudbase.net/ai/cloudbase-ai-toolkit/getting-started)。
