# 双人厨房（sams-kitchen）

两个人一起用的微信小程序：共享食材库存、今晚吃什么、我的菜谱与试做笔记。

## 开发环境

- [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)：创建并运行小程序
- Node.js：用于安装 skills

## 运行小程序

1. 微信开发者工具导入项目根目录（`project.config.json` 所在目录）
2. 按 [docs/cloudbase-setup.md](docs/cloudbase-setup.md) 创建云开发环境，把环境 ID 填入 `miniprogram/config.js`
3. 编译运行，首页为共享食材库存列表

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

完整步骤见 [docs/cloudbase-setup.md](docs/cloudbase-setup.md)：创建环境与集合、配置「仅成员可读写」安全规则、验收两个成员共享同一份测试库存而非成员无法访问。

## CloudBase MCP

按需接入，不作为第一版前置条件。参考 [CloudBase AI 工具文档](https://docs.cloudbase.net/ai/cloudbase-ai-toolkit/getting-started)。
