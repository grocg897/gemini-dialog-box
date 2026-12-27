# Gemini Dialog Box

**English** | [简体中文](./README.md)

A minimal, refined floating navigator for **Gemini Web** (`https://gemini.google.com`). Quickly jump across long conversations, filter prompts on demand, copy or refill questions, **lock your reading scroll position**, and **pin key anchors** to the top. Works seamlessly as an unpacked **Chrome / Edge extension** (running in `"world": "MAIN"` with full `TrustedHTML` compliance) or a **Tampermonkey / Violentmonkey userscript**.

## Features

* **Strong Scroll Lock**: Intercepts native `scrollTop`, `scrollTo`, and `scrollIntoView` at the source alongside continuous rAF guarding and background-tab visibility recovery—preventing Gemini from auto-scrolling on follow-ups while keeping manual wheel scrolling smooth.
* **Pinned Anchors**: Pin key prompts to a dedicated top section, saved automatically per conversation URL.
* **Minimalist Glass UI (v1.2.3)**: Monochrome SVG icons, tactile toggle switch for Scroll Lock, on-demand search (`Alt + F`), compact single-line outline, soft jump highlight, and accurate prompt extraction with `You said` prefix removal.

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Alt + L` | Toggle **Scroll Lock** |
| `Alt + F` | Open prompt filter (`Esc` to close) |
| `Alt + ↑` / `Alt + K` | Jump to previous prompt |
| `Alt + ↓` / `Alt + J` | Jump to next prompt |
| `Alt + P` | Collapse / expand the floating panel |

## Installation

### Option 1: Unpacked Chrome / Edge Extension (Recommended)
1. Download the `gemini_dialog_box_en` folder from this repository (or `gemini_dialog_box_zh` for Chinese UI).
2. Open `chrome://extensions/` (or `edge://extensions/`) and enable **Developer mode**.
3. Click **Load unpacked** and select the `gemini_dialog_box_en` folder.

### Option 2: Userscript
1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Copy `gemini_dialog_box_en/gemini_dialog_box_en.js` into a new userscript, save, and refresh `https://gemini.google.com`.

## Changelog

### v1.2.3
* Upgraded Scroll Lock to an anchor-first engine with text-fingerprint recovery, preventing downward jumps when Gemini virtualizes/unmounts earlier turns or appends new replies.
* Moved native scroll interception to `document_start` and added `window.scroll*` and `HTMLElement.prototype.focus({ preventScroll: true })` guards.

### v1.2.2
* Reversed outline numbering so the latest prompt is always `01` and earlier prompts count upward as you scroll up.

### v1.2.1
* Fixed prompt preview extraction mistakenly showing `[Image]` / `[Attachment]` on text prompts by reading Gemini's native `.query-text-line` / `.query-text` nodes directly.
* Further streamlined the UI: on-demand search bar (`Alt + F`), tactile toggle switch for Scroll Lock, compact single-line outline rows, removed footer clutter, and softened jump highlight.

### v1.2.0
* Redesigned UI with monochrome SVG icons, frosted glass styling, zero `innerHTML` for full `TrustedHTML` compliance in `"world": "MAIN"`, and `scrollTop` setter interception.

### v1.1.0 / v1.1.1
* Added Scroll Lock (`Alt + L`), Pinned Anchors, and quick Bottom jump button.

### v1.0.0
* Initial release.

## License

Licensed under the [MIT License](./LICENSE).
