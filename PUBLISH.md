# 上架插件市场（awesome-dsh-plugin / dshmarket）操作手册

制作人：老干妈-未来。本文只写已经查证过的公开规则。

## 0. 先说清楚两件事

- **插件市场不是投稿给市场本身**：dshmarket（DSH 内置的插件市场）每次打开都会拉
  `https://awesome-dsh-plugin.com/plugins.json`，这份目录由社区仓库
  [`awesome-dsh-plugin/awesome-dsh-plugin`](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)
  的 `data/plugins/*.yml` 生成。所以「上架」= 给那个仓库提一个 PR，加一个 yml 文件。
- **「专利」和「版权」是两回事**：本仓库做的是**著作权 + 署名 + 专有许可**（见 LICENSE、AUTHORS.md），
  这是软件作品最常见的「归我所有」标记。真要去专利局申请软件专利，需要找代理机构、交申请费，
  而且**先把代码公开到 GitHub 会破坏新颖性**，多数地区就再也申请不了了。

## 1. 前置条件

| 条件 | 说明 |
| --- | --- |
| 一个公开 GitHub 仓库 | 目录里要能看到 `package.json`，且必须含 `dsh.bundle.patch`（本仓库已有） |
| 仓库打 `dsh-plugin` topic | 硬性要求 |
| 仓库创建满 1 天 | CI 自动检查；不满就先等，不要推空提交 |
| GitHub Release 里挂一个 `.tgz` | 可选但强烈建议：市场优先展示 tarball 安装 |

## 2. 把本目录推成一个公开仓库

```powershell
cd "C:\Users\FUTURE MAX\Documents\deepseek-harness\default-workspace\dsh-plain-plugin-desc"
git init -b main
git add -A
git commit -m "feat: 插件功能精简翻译 v1.0.0 (制作人: 老干妈-未来)"
# 在 GitHub 网页上新建空仓库 dsh-plain-plugin-desc（不要勾 README），然后：
git remote add origin https://github.com/<你的GitHub用户名>/dsh-plain-plugin-desc.git
git push -u origin main
```

推送后到仓库 **Settings → Topics** 加 `dsh-plugin`。

## 3. 打 Release（tarball 安装用）

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE tools/build.mjs     # 先确认 client.js 是最新
& "C:\Program Files\nodejs\npm.cmd" pack --pack-destination dist
# 把 dist/dsh-plain-plugin-desc-1.0.0.tgz 复制成不带版本号的 dist/dsh-plain-plugin-desc.tgz
```

到 GitHub **Releases → Draft a new release**：

- Tag：`v1.0.0`（选中后创建）
- 附件：只传 `dsh-plain-plugin-desc.tgz`（一个 Release 只挂一个 tgz）
- 不要标成 pre-release（`latest/download/` 会跳过预发布）

目录里写 `releases/latest/download/dsh-plain-plugin-desc.tgz` 就是「永远指向最新版」的形式，
以后发新版不用再改市场条目。

## 4. 向 awesome-dsh-plugin 提 PR

Fork `awesome-dsh-plugin/awesome-dsh-plugin`，新建文件：

`data/plugins/<你的GitHub用户名>__dsh-plain-plugin-desc.yml`

内容（本目录 `marketplace/entry.yml` 已备好，把 `<你的GitHub用户名>` 换掉即可）：

```yaml
url: https://github.com/<你的GitHub用户名>/dsh-plain-plugin-desc
name: <你的GitHub用户名>/dsh-plain-plugin-desc
category: ui
description:
  en: "Replaces every installed plugin's blurb with one short plain-Chinese sentence, switchable on and off. Made by 老干妈-未来."
  zh: "把已安装插件的介绍换成一句中文大白话精简说明，可随时开关。制作人：老干妈-未来。"
tarball: https://github.com/<你的GitHub用户名>/dsh-plain-plugin-desc/releases/latest/download/dsh-plain-plugin-desc.tgz
```

规则速查：

- 描述里的英文冒号 `: ` 必须整体加引号，否则 YAML 解析失败。
- 一个 PR 最多 3 条；**只改自己这一条**，别动别人的。
- 分类贴不贴切不会被打回，审核会改。UI 类可选 `ui`（界面增强）、`tools`（工具）。
- 不要往 dshmarket 仓库提 PR，它明确不收条目。

PR 标题建议：`Add: dsh-plain-plugin-desc（插件功能精简翻译，作者 老干妈-未来）`

PR 正文按模板清单写：一个文件 / 有 `dsh.bundle` / 仓库满 1 天 / 分类 / 描述属实 / 有 topic。

## 5. 审核与生效

- 维护者合得很快，常见几分钟内批量合并；被要求改会打 `held: author` 标签，改完推同一分支即可。
- 合并后 market 的 `plugins.json` 是定时重建的，通常一天内生效；生效后 dshmarket 搜索
  「插件功能精简翻译」或 `dsh-plain-plugin-desc` 就能装。
- **已发布的 tag / Release 永远不要删、不要改写**，否则老用户的安装链接会断；要改就发新版本号。

## 6. 本机现状（2026-12-02）

- 本机没有 `gh` CLI、没有 GitHub token、npm 也未登录，因此**无法从这台机器直接推仓库或开 PR**。
- 本目录已 `git init` + 首次提交 + `v1.0.0` tag，Release 用的 tgz 已打进 `dist/`。
- 只差：你的 GitHub 账号（用户名 + 授权），或者你自己在网页上走第 2–4 步。
