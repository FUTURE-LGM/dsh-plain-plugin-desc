# 零基础把「插件功能精简翻译」放进 DSH 插件市场

制作人：老干妈-未来。跟着点就行，全程大约 20 分钟，不需要敲命令。

---

## 先回答「专利」

- **中国/大多数国家没有「点一下就成专利」这回事**。专利要写申请文件、交申请费、等审查（几个月到几年）。
- 而且软件专利有个硬门槛叫**新颖性**：代码一旦公开到 GitHub，绝大多数地区就**再也申请不了**了。
- 所以这里给你做的是软件作品真正管用的那套：**著作权 + 署名 + 专有许可**。
  - 作者/版权人写的是「老干妈-未来」，`LICENSE` 是「保留所有权利」，界面开关页底部也钉了一行「制作人：老干妈-未来 · 版权所有 © 2026」。
  - 别人能装、能用，但不能删你的名、不能改、不能拿去卖。
- 如果以后真要申专利：**先别公开发布**，先找专利代理机构申请，再上架。

## 上架到底是怎么回事

DSH 里的插件市场（dshmarket）自己不收插件，它每次打开都去读社区索引
[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)。
所以「上架」= 你做两件事：

1. 把你的插件放到一个**公开的 GitHub 仓库**；
2. 给 awesome-dsh-plugin 提一个 PR，加一个 YAML 文件。

审核合并后，市场里就能搜到、能一键安装。

---

## 第 1 步：注册 GitHub（约 3 分钟）

1. 打开 https://github.com/signup
2. 填邮箱 → 密码 → 用户名（**用户名记住，后面要用**，比如 `laoganma-future`）
3. 邮箱收验证码，验证通过。

## 第 2 步：建仓库（约 1 分钟）

1. 右上角 **+ → New repository**
2. Repository name 填：`dsh-plain-plugin-desc`
3. 选 **Public**（必须公开，市场才能装）
4. 下面的 Add README / .gitignore / license **全部不勾**
5. 点 **Create repository**

## 第 3 步：把文件传上去（约 3 分钟）

打开这个文件夹：

```
C:\Users\FUTURE MAX\Documents\deepseek-harness\default-workspace\dsh-plain-plugin-desc\dist\upload
```

1. 全选里面的**所有文件和文件夹**（`docs`、`locale`、`tools`、`marketplace` 也要）
2. 在新仓库页面点 **Add file → Upload files**
3. 把选中的东西**拖进浏览器窗口**，等它列完
4. 下面 Commit changes 直接点绿色按钮

> 拖文件夹没反应的话，装一个 **GitHub Desktop**（https://desktop.github.com），
> Clone 你的仓库 → 把 upload 里的东西复制进去 → Commit → Push，效果一样。

## 第 4 步：加一个标签（30 秒，硬性要求）

仓库页 → 右边 **About** 旁的齿轮 → **Topics** 填 `dsh-plugin` → 保存。

## 第 5 步：发一个 Release（约 2 分钟）

1. 仓库页右边 **Releases → Create a new release**
2. Tag 填 `v1.0.0`，选 **Create new tag on publish**
3. 标题填 `v1.0.0 · 插件功能精简翻译`
4. 附件拖这个文件（**注意用不带版本号的那个**）：

```
C:\Users\FUTURE MAX\Documents\deepseek-harness\default-workspace\dsh-plain-plugin-desc\dist\dsh-plain-plugin-desc.tgz
```

5. **不要**勾 "Set as a pre-release" → 点 **Publish release**

## 第 6 步：等 1 天

社区 CI 会检查「仓库创建满 1 天」。今天先别急着提 PR，明天再继续。

## 第 7 步：提 PR（约 5 分钟）

1. 打开 https://github.com/awesome-dsh-plugin/awesome-dsh-plugin → 右上 **Fork** → **Create fork**
2. 在你 fork 出来的仓库里点 **Add file → Create new file**
3. 文件名（注意路径要带斜杠）填：

```
data/plugins/<你的GitHub用户名>__dsh-plain-plugin-desc.yml
```

例如用户名是 `laoganma-future`，就填 `data/plugins/laoganma-future__dsh-plain-plugin-desc.yml`。

4. 内容整段粘贴（把两处 `<你的GitHub用户名>` 换掉）：

```yaml
url: https://github.com/<你的GitHub用户名>/dsh-plain-plugin-desc
name: <你的GitHub用户名>/dsh-plain-plugin-desc
category: ui
description:
  en: "Replaces every installed plugin's blurb with one short plain-Chinese sentence, switchable on and off. Made by 老干妈-未来."
  zh: "把已安装插件的介绍换成一句中文大白话精简说明，可随时开关。制作人：老干妈-未来。"
tarball: https://github.com/<你的GitHub用户名>/dsh-plain-plugin-desc/releases/latest/download/dsh-plain-plugin-desc.tgz
```

5. 点 **Commit changes**（提交到你 fork 的 main 就行）
6. 回到 fork 首页，点 **Contribute → Open pull request**
7. 标题填：

```
Add: dsh-plain-plugin-desc（插件功能精简翻译，作者 老干妈-未来）
```

8. 正文粘贴：

```markdown
新增一个插件条目：dsh-plain-plugin-desc（插件功能精简翻译）。

- 作用：把「已安装插件」列表里每个插件的介绍，替换成一句中文大白话精简说明，可随时开关。
- 作者 / 版权：老干妈-未来（专有许可，保留所有权利）。
- 仓库为纯新仓库，仅本条目一个文件改动；包内已声明 `dsh.bundle.patch`，仓库已打 `dsh-plugin` topic。
- 描述与实际功能一致：只改描述文本，不碰其它 UI。
```

9. 点 **Create pull request**。

## 第 8 步：等合并

- 维护者合得很快，常见几分钟到一天；被要求改会打 `held: author` 标签，按评论改完再提交到同一分支即可。
- 合并后市场目录是定时重建的，一般一天内生效。
- 生效后，在 DSH 插件市场搜「插件功能精简翻译」或 `dsh-plain-plugin-desc` 就能装。
- **已发布的 tag / Release 永远别删别改**，不然已经装了的人会断链；要更新就发 `v1.0.1`。

---

## 常见卡点

| 现象 | 原因 / 处理 |
| --- | --- |
| CI 说 `dsh.bundle` 缺失 | 你传的 `package.json` 不是最新版，重新上传本目录的 `package.json` |
| YAML 报解析错误 | 英文描述里有 `: `，必须像上面那样整体加英文引号 |
| 提示仓库太新 | 建仓不满 1 天，等满再提，别推空提交 |
| 市场搜不到 | 刚合并要等重建；或条目被改了分类，搜包名 `dsh-plain-plugin-desc` |
| 装完没变化 | 刷新页面；插件页顶部应出现「插件功能精简翻译」页签 |

---

## 附：本机已经替你做完的部分

- 作者 / 版权 / 专有许可：`package.json`、`AUTHORS.md`、`LICENSE`、界面作者行 ✅
- 版本 `1.0.0`、git 仓库、`v1.0.0` tag、可上传的干净目录 `dist/upload`、Release 用 tgz ✅
- 市场条目 YAML 模板：`marketplace/entry.yml` ✅
- 只差你的 GitHub 账号：第 1–7 步点一遍即可。
