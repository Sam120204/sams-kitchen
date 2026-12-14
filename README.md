# 双人厨房（sams-kitchen）

两个人一起用的微信小程序：共享食材库存、今晚吃什么、我的菜谱与试做笔记。

## 开发环境

- [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)：创建并运行小程序
- Node.js：用于安装 skills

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

1. 登录[云开发控制台](https://console.cloud.tencent.com/tcb)创建环境，开通文档数据库
2. 在小程序后台关联云开发环境，获取环境 ID
3. 微信开发者工具中开启「云开发」并填入环境 ID
4. 配置安全规则：仅项目成员可读写（两个账号加入成员白名单）
5. 验收：两个成员能读写同一份测试库存，非成员无法访问

## CloudBase MCP

按需接入，不作为第一版前置条件。参考 [CloudBase AI 工具文档](https://docs.cloudbase.net/ai/cloudbase-ai-toolkit/getting-started)。
