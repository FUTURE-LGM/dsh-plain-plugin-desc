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
- 状态存在浏览器 localStorage（键 `dsh-plain-plugin-desc:enabled`），重开界面仍保持。
- 在「已安装」里停用本插件，也会整体关掉改写。

切回「已安装」列表即可看到变化：该列表每次挂载都会重新向 locale 服务取词，所以不需要刷新页面；若列表一直挂着不重挂，刷新一次即可。

## 实现方式

插件没有改 DOM，也不依赖卡片的具体 class：

1. 插件管理页在渲染每张卡片时调用 `ctx.locale.resolveText(meta.description)`（见 `packageText()`）。
2. 本插件在 `apply` 里临时包住 `locale.resolveText`：先按原逻辑解析出字符串，再查字典；命中的替换成中文，没命中的原样返回。
3. 卸载/停用时在 `ctx.effect` 的清理函数里还原原方法。

好处是列表、详情页、市场卡片共用同一个出口，一次改写全覆盖；React 重渲染时也不会被覆盖回去。

## 新插件如何自动翻（Host 半）

前端拿不到磁盘，所以翻译由 Host 半做，结果通过 `webserver/index-inject` 注入到页面全局
`window.__PLAIN_PLUGIN_DESC__`，前端优先查内置字典、再查这份运行时字典。

1. Host 读 profile 的 `package.json`（dependencies + dsh.profile.bundles）列出已装插件；
2. 逐个解析包目录，读 `package.json` 的 description 和 `locale/*.json` 的 `meta.description`；
3. 若某个语言文件里已经有中文（含汉字），就直接拿它当中文简介，覆盖同一包的其它语言文案；
4. 否则用 MyMemory（失败再试 Google）机翻，句子取第一句、超过 80 字截断，并做术语纠正
   （agents→智能体、tokens→Token 等）；
5. 结果写 `dsh-plain-plugin-desc-cache.json`，同一条文案只翻一次；启动后 5 分钟再扫一遍。

所以新装的插件不需要重建字典：装完刷新页面，Host 已经把它翻好并注入页面。

## 覆盖面与边界

- 字典在构建时从本机实际安装的包读取，会把每个包的 `locale/*.json` 里所有语言的 `meta.description` 以及 `package.json` 的 `description` 都映射到同一句中文。
- 新装的插件走 Host 自动扫描 + 机翻（MyMemory/Google），只翻公开描述，缓存到 profile 目录；机翻质量不如人工，术语已做常见纠正。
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
