/**
 * Source of truth for the plain-Chinese one-liners.
 *
 * Key = installed package name. The build reads that package's real description
 * strings (locale/*.json meta.description + package.json description) and maps
 * every variant to the summary below, so the runtime dictionary matches exactly
 * what the Plugins page resolves — in any UI language the package ships.
 */
export const SUMMARIES = {
  'dsh-plain-plugin-desc': '把每个插件的功能简介精简翻译成中文大白话，可随时开关。',

  'dshmarket': '在 DSH 里逛插件市场，一键装插件。',
  '@nagi-ovo/dsh-visualize': '让 AI 在聊天里直接画图表、做小模拟和界面草图。',
  '@xmanrui/dsh-im': '把微信、QQ、Telegram、Discord 等聊天软件接进 DSH。',
  'billion-context': '自动压缩对话上下文，长聊不爆、少花 token。',
  'cc-safety-net': '拦下删库等危险命令和敏感文件访问。',
  'ds-harness-remote': '用手机或网页安全地远程连这台电脑上的工作区。',
  'dsh-better-sidebar': '右侧加一栏文件树、编辑器、改动、任务和侧聊。',
  'dsh-context': '看上下文都由什么组成、用了多少 token。',
  'dsh-cost-meter': '统计每次对话花多少钱，还能看余额和历史账单。',
  'dsh-media-desk': '一句话记灵感，自动生成口播稿、标题、封面和配图。',
  'dsh-rewind-plugin': '把对话回退到之前的某条消息，并恢复当时的文件。',
  'dsh-skin-market': '逛、搜、装、管界面皮肤。',
  'dsh-whale-widget': '右下角养一只看余额的小鲸鱼挂件。',
  'dsh-world': '给 AI 加跨会话记忆、人设和日常作息。',
  'surfcore': 'QQ 和 B站合体插件：一个设置窗、双向记忆、账号对齐。',

  '@deepseek-ai/dsh-base': 'DSH 的核心基础包，撑起整个运行框架。',
  '@deepseek-ai/dsh-web-app': 'DSH 的网页界面基础包。',
  '@deepseek-ai/dsh-experimental-plugin-market-bundle': '实验性的插件市场功能包。',
};
