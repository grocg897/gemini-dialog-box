# Gemini 对话框导航器 (Gemini Dialog Box)

[English](./README_en.md) | **简体中文**

一个为 **Gemini 网页端**（`https://gemini.google.com`）打造的极简高质感悬浮导航插件，支持对话目录快速跳转、按需筛选、一键复制/回填、**强力锁定页面防自动滚动**以及**置顶关键对话锚点**。兼容 **Chrome / Edge 本地加载扩展**（原生运行于 `MAIN` 世界，零 `TrustedHTML` 报错）与 **Tampermonkey / Violentmonkey 油猴脚本**。

## 核心功能

* **锁定页面位置**：原生 `scrollTop` / `scrollTo` / `scrollIntoView` 源头拦截 + 逐帧回弹 + 后台标签页切回校正，阻止追问或流式输出时页面自动滚到底部，同时保留手动滚轮微调。
* **置顶对话锚点**：将重要的总体回答或关键提问一键置顶在列表顶部，按对话 URL 自动保存。
* **极简磨砂界面（v1.2.3）**：统一单色线性 SVG 图标、拨动式锁定开关、按需展开搜索栏（`Alt + F`）、高密度单行目录与柔和跳转高亮，自动剥离 `You said` / `你说` 前缀并准确识别纯图/附件消息。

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
