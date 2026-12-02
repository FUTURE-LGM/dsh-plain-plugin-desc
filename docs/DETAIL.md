# 插件功能精简翻译（dsh-plain-plugin-desc）

## 它解决什么

插件管理页的「已安装」列表用的是每个插件包自带的 `description`：多数是英文长句，有的还是厂商宣传语，看不出这个插件到底干嘛。本插件把这段介绍替换成一句中文大白话，例如：

| 插件 | 原来 | 现在 |
| --- | --- | --- |
| dsh-context | DeepSeek Harness officially recommended context insight and management plugin provides a context browser, context trends… | 看上下文都由什么组成、用了多少 token。 |
| billion-context | A context-compression plugin — small context windows (a 100K context is enough), 5x fewer tokens… | 自动压缩对话上下文，长聊不爆、少花 token。 |
| dsh-rewind-plugin | Rewind to an earlier message, optionally restoring workspace files. | 把对话回退到之前的某条消息，并恢复当时的文件。 |

## 开关

插件管理页顶部标签栏会多出一个 **「插件功能精简翻译」** 页签，里面就是总开关：

- **开**（默认）：卡片介绍显示中文简报。
- **关**：恢复原文；再打开又变回中文。
- 状态存在浏览器 Cookie（`dsh-plain-plugin-desc=enabled=0|1`）和 localStorage（键 `dsh-plain-plugin-desc:enabled`），重开界面仍保持。
- 在「已安装」里停用本插件，也会整体关掉改写。

切回「已安装」列表即可看到变化：该列表每次挂载都会重新向 locale 服务取词，所以不需要刷新页面；开关本身还会主动通知一次刷新，列表挂着也会跟着变。

## 实现方式

插件没有改 DOM，也不依赖卡片的具体 class：

1. 插件管理页在渲染每张卡片时调用 `ctx.locale.resolveText(meta.description)`（见 `packageText()`）。
2. 本插件在 `apply` 里临时包住 `locale.resolveText`：先按原逻辑解析出字符串，再依次查「内置字典 → 运行时字典（Host 自动扫描/机翻）」；命中的替换成中文，没命中的原样返回。
3. 卸载/停用时在 `ctx.effect` 的清理函数里还原原方法。

好处是列表、详情页、市场卡片共用同一个出口，一次改写全覆盖；React 重渲染时也不会被覆盖回去。

## 新插件如何自动翻（Host 半）

前端拿不到磁盘、也不适合直接跨域调翻译，所以翻译由 Host 半做，结果有两条路进页面：

1. **页面注入**：每次 index 渲染时通过 `webserver/index-inject` 把 `window.__PLAIN_PLUGIN_DESC__` 写进页面（首屏就有数据）；
2. **实时同步**：Host 注册 `/dsh-plain-plugin-desc.json` 路由，前端每 5 秒（以及窗口重新聚焦时）拉一次，发现 `updatedAt` 或字典大小变化就合并并通知列表重渲染。

Host 的工作流程：

1. 找 profile：优先 `DSH_PROFILE_DIR`；没有就扫 `~/.dsh/profiles/*`，挑依赖/包含本插件的那个；再兜底 `desktop`。
2. 读 profile 的 `package.json`（dependencies + dsh.profile.bundles）列出已装插件，逐个解析包目录（profile/node_modules、DSH_INSTALL_DIR 下的 node_modules 及其兄弟目录，覆盖内置包）。
3. 读 `package.json` 的 description 和 `locale/*.json` 的 `meta.description`；某个语言文件里已经有中文（含汉字）就直接拿它当中文简介，覆盖同一包的其它语言文案。
4. 否则用 MyMemory（失败再试 Google）机翻，句子取第一句、约 80 字截断，并做术语纠正（agents→智能体、tokens→Token 等）。
5. 结果写 `<profile>/dsh-plain-plugin-desc-cache.json`，同一条文案只翻一次。
6. 触发时机：启动后 1 秒首扫；`fs.watch` 监听 profile 和 `node_modules`（1.2 秒防抖），新装插件几秒内就会被扫到；另外每 2 分钟兜底重扫一次。

所以新装的插件不需要重建字典、也不需要刷新页面：装完几秒内，列表里的英文介绍就会自动变成中文。

## 覆盖面与边界

- 字典在构建时从本机实际安装的包读取，会把每个包的 `locale/*.json` 里所有语言的 `meta.description` 以及 `package.json` 的 `description` 都映射到同一句中文。
- 新装的插件走 Host 自动扫描 + 机翻（MyMemory/Google），只翻公开描述，缓存到 profile 目录；机翻质量不如人工，术语已做常见纠正。
- 换电脑安装后不需要改任何路径：profile 会自动发现；内置包位置也会从可执行文件推断。
- 未收录且翻译失败的：介绍原样显示（不乱翻、不截断）。
- 只改「描述文本」，插件名、按钮、状态等其它文案不动。

## 维护

```powershell
# 1. 在 tools/summaries.mjs 里加/改「包名 -> 中文一句话」
# 2. 重新生成 client.js
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE tools/build.mjs
```

构建输出会报告未找到的包和最终命中键数量。
