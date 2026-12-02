# dsh-plain-plugin-desc · 插件功能精简翻译

> 制作人：**老干妈-未来** · 版权所有 © 2026 · 保留所有权利

把「插件」页面 →「已安装」里每张插件卡片上那句难懂的外文介绍，换成一句中文大白话：这个插件大概是干嘛的。

## 用法

装好后打开 插件页面，已安装列表里的插件介绍就会变成中文一句话说明。

- **总开关**：插件页面顶部多了一个 **「插件功能精简翻译」** 标签页，里面有一个开关。关掉后回到「已安装」列表，介绍恢复原文。
- 开关状态会记住（Cookie + localStorage），重开界面也保持。
- 也可以直接在已安装列表里停用本插件，效果等同于关闭。

## 覆盖范围

- 已安装列表和插件详情页里的介绍都会被改写；插件市场卡片上如果出现完全相同的原文，也会一并改写。
- 目前收录了本机已安装的 19 个插件/基础包；新装的插件如果没收录，会原样显示它的介绍，不会乱翻。
- 字典按「插件包名 → 中文一句话」维护在 `tools/summaries.mjs`。

## 新装的插件也能翻（v1.1 起）

不用再手动加字典，换台电脑也不用改配置。Host 半会自己找到 profile（优先 `DSH_PROFILE_DIR`，没设就扫描 `~/.dsh/profiles/*` 里装了本插件的那个），然后：

1. 插件自带中文简介（`locale/zh*.json` 的 `meta.description`）→ 直接用它；
2. 内置字典里有 → 用字典那句；
3. 都没有 → 调公开翻译接口（MyMemory 为主、Google 兜底）翻成中文，**结果缓存在**
   `<profile>/dsh-plain-plugin-desc-cache.json`，下次不再重复翻。

**及时性**：装完新插件，Host 会在 1 秒左右监听到 `node_modules` 变化并重新扫描；页面每 5 秒向 Host 拉一次最新结果，所以不用刷新页面，列表里几秒内就会变成中文。后台另外每 2 分钟兜底扫一遍。

扫描结果有两条路送到页面：页面加载时由 Host 注入初始化数据，之后由 `/dsh-plain-plugin-desc.json` 持续同步。插件页的「插件功能精简翻译」标签页会显示「已自动扫描 N 个插件 / 自动翻译 M 条」和一个「立即同步」按钮。

> 扫描只在 Host 本机做，只把插件包里公开的描述文字发给翻译接口，不发任何本地文件或对话内容。
> 运行日志：`<profile>/dsh-plain-plugin-desc.log`。

## 重新生成字典

机器上装了新插件后，把它的包名和中文一句话加进 `tools/summaries.mjs`，然后运行：

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE tools/build.mjs
```

构建脚本会读取每个包真实的 `locale/*.json` 与 `package.json` 描述，把所有语言版本都映射到同一句中文，生成 `client.js`。缺包时会打印未覆盖清单。

离线自检（不需要打开界面）：

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE tools/test-client.mjs
& $env:DSH_NODE_EXECUTABLE tools/test-host.mjs
```

## 结构

- `client.js`：唯一运行时入口（生成产物）。包住 `ctx.locale.resolveText` 这一个渲染取词出口，只替换命中的描述字符串；不碰 DOM。
- `index.js`：Host 半。找 profile、扫描已安装插件、机翻 + 缓存、通过页面注入和 `/dsh-plain-plugin-desc.json` 两条路把结果送给前端。
- `cordis.patch.yml`：把插件插进 profile。
- `locale/{zh,en}.json`：本插件自己的卡片标题与开关页文案。
- `tools/`：字典源 `summaries.mjs`、模板 `client.template.js`、构建 `build.mjs`、前端自检 `test-client.mjs`、Host 自检 `test-host.mjs`。

## 安装

- 本机开发态：`plugin_manager install_bundle` 指向本目录（已装好，profile 里是一条 `link:` 依赖）。
- 市场态：从插件市场安装后，插件页顶部标签栏会出现「插件功能精简翻译」页签。

## 署名与版权

- 制作人 / 作者 / 版权所有者：**老干妈-未来**（Lao Gan Ma · Future）
- 版权：Copyright © 2026 老干妈-未来，保留所有权利。
- 许可：专有许可，允许在 DeepSeek Harness 内安装使用；复制、修改、再分发、商业使用需事先书面许可。全文见 [LICENSE](./LICENSE)，署名见 [AUTHORS.md](./AUTHORS.md)。
- 界面开关页底部也带一行「制作人：老干妈-未来 · 版权所有 © 2026」，删不掉。

## 上架插件市场

见 [PUBLISH.md](./PUBLISH.md)。一句话：插件市场（dshmarket）的目录来自社区索引
`awesome-dsh-plugin`，收录方式是在该仓库提一个 `data/plugins/<owner>__<repo>.yml` 的 PR，
审核通过后市场里就能搜到，不用单独投稿给市场。
