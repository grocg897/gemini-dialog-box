# Gemini 对话框导航器 (Gemini Dialog Box)

[English](./README_en.md) | **简体中文**

一个为 **Gemini 网页端**（`https://gemini.google.com`）打造的极简高质感悬浮导航插件，支持对话目录快速跳转、按需筛选、一键复制/回填、**强力锁定页面防自动滚动**以及**置顶关键对话锚点**。兼容 **Chrome / Edge 本地加载扩展**（原生运行于 `MAIN` 世界，零 `TrustedHTML` 报错）与 **Tampermonkey / Violentmonkey 油猴脚本**。

## 核心功能

* **锁定页面位置**：原生 `scrollTop` / `scrollTo` / `scrollIntoView` 源头拦截 + 「段落锚点 + 对话轮次锚点」双锚点回弹 + `ResizeObserver` 绘制前同帧校正（0.5 px 精度）+ Shadow DOM 滚动容器覆盖 + 后台/最小化切回即时校正，阻止追问或流式输出时页面自动滚动或微动，同时保留手动滚轮微调。
* **置顶对话锚点**：将重要的总体回答或关键提问一键置顶在列表顶部，按对话 URL 自动保存。
* **极简磨砂界面（v1.2.9）**：统一单色线性 SVG 图标、拨动式锁定开关、按需展开搜索栏（`Alt + F`）、高密度单行目录与柔和跳转高亮，自动剥离 `You said` / `你说` 前缀并准确识别纯图/附件消息。

## 快捷键

| 快捷键 | 功能说明 |
| :--- | :--- |
| `Alt + L` | 开启 / 关闭「锁定页面位置」 |
| `Alt + F` | 打开筛选搜索框（`Esc` 收起） |
| `Alt + ↑` / `Alt + K` | 跳转到上一条提问 |
| `Alt + ↓` / `Alt + J` | 跳转到下一条提问 |
| `Alt + P` | 折叠 / 展开悬浮窗 |

## 安装方法

### 方式一：Chrome / Edge 开发者模式加载（推荐）
1. 下载本仓库中的 `gemini_dialog_box_zh` 文件夹（英文界面请使用 `gemini_dialog_box_en`）。
2. 打开浏览器扩展页（`chrome://extensions/` 或 `edge://extensions/`），开启右上角**开发者模式**。
3. 点击**加载已解压的扩展程序**，选择 `gemini_dialog_box_zh` 文件夹即可。

### 方式二：油猴脚本
1. 在浏览器中安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/) 扩展。
2. 复制 `gemini_dialog_box_zh/gemini_dialog_box_zh.js` 全部代码并新建脚本保存，刷新 `https://gemini.google.com` 即可生效。

## 更新日志

### v1.2.9
* 修复 `<bard-sidenav>` 外壳节点导致主聊天区被误判为侧边栏的核心根因：
  * **彻底修复 `isInsideSidebar(node)` 误杀**：Gemini 的 `<bard-sidenav>` 实际包裹了整个应用外壳（含左侧抽屉与中间主聊天区 `<bard-sidenav-content>`）。现改为优先排除主聊天区（命中 `bard-sidenav-content, chat-window, infinite-scroller[data-test-id="chat-history-container"], main` 直接返回 `false`），并从侧边栏选择器中移除 `bard-sidenav`（仅保留 `side-navigation-v2, bard-sidenav-drawer, mat-sidenav, [role="navigation"], nav`），使 `shouldBlock()` 源头拦截、鼠标滚轮意图识别与锚点捕获全部恢复正常。
  * **消除开启锁定瞬间的跳动回归**：移除 `v1.2.8` 强制展开离屏 `500 px` 占位对话的 `content-visibility: visible !important` 规则，并在 `setScrollLock(true)` 中先执行 `captureAllScrollPositions()` 再添加 `gdb-scroll-locked` 类名。
  * **保留稳态保护机制**：保持原子化 `isRestoring`（绝不包裹 `dispatchEvent('scroll')`）、`380 ms` 手动滚轮惯性宽限窗口与 `600 ms` 历史翻页回溯静默窗口。

### v1.2.8
* 基于实测调试日志精准修复锁定状态下的三项核心问题：
  * **堵住回溯 `isRestoring` 重入漏洞**：移除 `1b` 历史回溯中手动派发的 `dispatchEvent(new Event('scroll'))`，并将 `state.isRestoring = true` 严格限制在单行原生滚动调用（`nativeScrollTo` / `nativeScrollTopDesc.set`）内部，防止 Gemini `infinite-scroller[data-test-id="chat-history-container"]` 的同步 `scroll` 回调绕过 `shouldBlock()` 强行滚回底部。
  * **修复锁定状态下鼠标滚轮卡顿**：将手动滚轮宽限窗口从 `160 ms` 放宽至 `380 ms`（完整覆盖 Chromium 滚轮平滑惯性，在 `ResizeObserver`、`enforceAllLockedPositions` 与滚动监听中统一生效），并限制 `1b` 翻页回溯仅在用户停止滚动超过 `600 ms` 后才允许触发。
  * **消除 `content-visibility: auto` 离屏占位塌缩跳变**：锁定期间强制 `.conversation-container` 与 `.turn-content-visibility` 为 `content-visibility: visible !important`（避免离屏或最小化时塌缩为 `500 px` 估算高度），开启/解除锁定时先记录可见锚点并在同帧无感补偿高度差；同时优先锁定真实聊天容器 `infinite-scroller[data-test-id="chat-history-container"]`。

### v1.2.7
* 彻底压制「发送新提问 / 窗口最小化或切后台再切回」时残留的 1–2 px 微动：
  * 新增 `ResizeObserver` 同帧校正（布局之后、绘制之前），覆盖 Angular `infinite-scroller` 占位高度变化、流式重渲染、`content-visibility` 等导致的锚点上方高度变化，不再晚一帧才回弹；漂移阈值由 1.5 px 收紧至 0.5 px。
  * 锚点引擎升级为「段落锚点 + 对话轮次锚点」双锚点：段落被 Gemini 重新渲染时由轮次锚点无缝接管，不再误触发历史回溯；锚点只在主聊天滚动容器内选取，排除输入框、代码块 / 表格等内层滚动区域导致的误判。
  * 锁定期间禁用 `scroll-snap-type`；通过 `adoptedStyleSheets` 向开放 Shadow DOM 注入 `overflow-anchor: none` / `scroll-behavior: auto` / `scroll-snap-type: none`，并为 Shadow DOM 内的滚动容器单独挂载 `scroll` 监听（`scroll` 事件不穿透 Shadow 边界）。
  * `scrollIntoView` 兜底后自动复原被连带滚动的 `overflow: hidden` 祖先与窗口偏移；移除 0 / 最大值钳制，兼容 `column-reverse`（负 `scrollTop`）布局。
  * 窗口恢复：`visibilitychange` / `resize` 同步即时校正 + 双 rAF + 分段复查（至 1.5 s）。
  * 锁定时不再拦截输入框自身滚动，长提问输入时光标保持可见。

### v1.2.6
* 修复最小化窗口或切换后台标签页时锁定失效的问题：隐藏期间暂停依赖视口几何的锚点计算与回溯超时计时（同时保持底层滚动拦截常驻），切回前台/恢复窗口时自动重置回溯计时并多次强校验拉回，同时优化顶部的微动触发机制以稳定唤醒长对话翻页。

### v1.2.5
* 新增长对话「自动翻页回溯」机制：当锁定位置位于更早的历史轮次（如第 20+ 条）而被 Gemini 虚拟滚动临时卸载回 10 条时，自动持续触发顶部历史加载直至目标段落重新挂载并精准拉回原位。

### v1.2.4
* 修复新版 Gemini 界面下锚点选择器漏匹配及滚动容器误判问题：直接沿当前可见提问/段落向上定位真实滚动容器（兼容 `document.scrollingElement`），并在虚拟滚动重载恢复后通过原生 `scrollIntoView` 兜底精准拉回原位。

### v1.2.3
* 重构为「可见内容锚点优先 + 文本指纹回溯」锁定引擎，彻底解决 Gemini 虚拟滚动卸载上方历史消息或发送新提问时页面往下跳动的问题。
* 拦截时机提前至 `document_start`，并新增 `window.scrollTo` 与 `HTMLElement.prototype.focus` 防滚拦截。

### v1.2.2
* 调整目录编号为倒序计数：最新一条对话固定编号为 `01`，向上翻阅历史对话时编号依次递增。

### v1.2.1
* 修复提问文本预览误判为 `[图片]` / `[附件]` 的问题：优先精准读取 Gemini 原生提问文本节点（`.query-text-line` / `.query-text`）。
* 进一步精简视觉层级：搜索框改为按需展开（`Alt + F`）、锁定按钮升级为拨动开关样式、目录改为高密度单行省略、移除冗余底部状态栏并柔化跳转高亮效果。

### v1.2.0
* 全套单色 SVG 图标与磨砂玻璃 UI 重构，零 `innerHTML` 全面兼容 `TrustedHTML` 与 `"world": "MAIN"` 源头滚动拦截。

### v1.1.0 / v1.1.1
* 新增锁定当前位置（`Alt + L`）、置顶对话锚点与一键跳转底部按钮。

### v1.0.0
* 首个正式版本发布。

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
