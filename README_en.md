# Gemini Dialog Box

**English** | [简体中文](./README.md)

A minimal, refined floating navigator for **Gemini Web** (`https://gemini.google.com`). Quickly jump across long conversations, filter prompts on demand, copy or refill questions, **lock your reading scroll position**, and **pin key anchors** to the top. Works seamlessly as an unpacked **Chrome / Edge extension** (running in `"world": "MAIN"` with full `TrustedHTML` compliance) or a **Tampermonkey / Violentmonkey userscript**.

## Features

* **Strong Scroll Lock**: Intercepts native `scrollTop`, `scrollTo`, and `scrollIntoView` at the source, restores position with dual anchors (paragraph + conversation turn), corrects drift in the same frame before paint via `ResizeObserver` (0.5 px precision), covers Shadow DOM scrollers, and re-aligns instantly after background-tab / minimized-window restore—preventing auto-scroll and micro-drift on follow-ups or streaming while keeping manual wheel scrolling smooth.
* **Pinned Anchors**: Pin key prompts to a dedicated top section, saved automatically per conversation URL.
* **Minimalist Glass UI (v1.2.9)**: Monochrome SVG icons, tactile toggle switch for Scroll Lock, on-demand search (`Alt + F`), compact single-line outline, soft jump highlight, and accurate prompt extraction with `You said` prefix removal.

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

### v1.2.9
* Fixed the core root cause where `<bard-sidenav>` caused the main chat area to be misclassified as the sidebar:
  * **Fixed `isInsideSidebar(node)` false positive**: In Gemini's DOM, `<bard-sidenav>` is the outer app shell wrapping both the left drawer and the main `<bard-sidenav-content>` chat area. `isInsideSidebar` now explicitly excludes `bard-sidenav-content, chat-window, infinite-scroller[data-test-id="chat-history-container"], main` first and removes `bard-sidenav` from the sidebar selector (keeping only `side-navigation-v2, bard-sidenav-drawer, mat-sidenav, [role="navigation"], nav`), restoring full `shouldBlock()` `scrollTop` interception, smooth wheel scrolling, and anchor tracking.
  * **Fixed instant jump regression when toggling Scroll Lock**: Removed `content-visibility: visible !important` (avoiding forced expansion of offscreen `500 px` placeholder turns) and ensured `captureAllScrollPositions()` runs before adding the `gdb-scroll-locked` class in `setScrollLock(true)`.
  * **Retained stability guards**: Kept atomic `isRestoring` scoping (never wrapping `dispatchEvent('scroll')`), the `380 ms` manual wheel inertia grace window, and the `600 ms` upward pagination recovery idle gate.

### v1.2.8
* Fixed three root causes identified from live Gemini scroll-debugger traces:
  * **Closed `isRestoring` re-entrancy hole during history recovery**: Removed synthetic `dispatchEvent(new Event('scroll'))` in `1b` pagination recovery and strictly confined `state.isRestoring = true` to single atomic native scroll calls (`nativeScrollTo` / `nativeScrollTopDesc.set`), preventing Gemini's synchronous `scroll` handler on `infinite-scroller[data-test-id="chat-history-container"]` from bypassing `shouldBlock()` and snapping back to the bottom.
  * **Fixed mouse-wheel sticking while locked**: Expanded the manual user-scroll grace window from `160 ms` to `380 ms` (covering Chromium smooth wheel inertia uniformly across `ResizeObserver`, `enforceAllLockedPositions`, and scroll listeners) and gated `1b` upward pagination recovery on `> 600 ms` of user-scroll idle time.
  * **Eliminated `content-visibility: auto` placeholder height jumps**: Forced `content-visibility: visible !important` on `.conversation-container` and `.turn-content-visibility` while locked (preventing offscreen / minimized turns from collapsing to `500 px` intrinsic placeholders) with pre-paint anchor compensation on lock toggle, while prioritizing `infinite-scroller[data-test-id="chat-history-container"]` as the primary locked scroller.

### v1.2.7
* Eliminated the residual 1–2 px drift when sending a new prompt or restoring a minimized window / background tab:
  * Same-frame correction via `ResizeObserver` (after layout, before paint) for height changes above the anchor (Angular `infinite-scroller` placeholders, streaming re-renders, `content-visibility`) instead of snapping back one frame late; drift tolerance tightened from 1.5 px to 0.5 px.
  * Dual-anchor engine (paragraph anchor + conversation-turn anchor): when Gemini re-renders a paragraph the turn anchor takes over seamlessly instead of falsely triggering history back-tracking; anchors are chosen only inside the main chat scroller, ignoring the input box and nested code / table scrollers.
  * `scroll-snap-type` is disabled while locked; `overflow-anchor: none` / `scroll-behavior: auto` / `scroll-snap-type: none` are injected into open Shadow DOM via `adoptedStyleSheets`, and Shadow DOM scrollers get their own `scroll` listeners (scroll events are not composed).
  * The `scrollIntoView` fallback now restores `overflow: hidden` ancestors and the window offset it dragged along; removed 0 / max clamping so `column-reverse` (negative `scrollTop`) layouts work.
  * Window restore: synchronous correction on `visibilitychange` / `resize`, plus double-rAF and staged re-checks up to 1.5 s.
  * The input box's own scrolling is no longer blocked while locked, so the caret stays visible when typing long prompts.

### v1.2.6
* Fixed Scroll Lock failing when the browser window is minimized or in a background tab: pauses layout-dependent anchor math and recovery timeouts while hidden (keeping native scroll blockers active), resets recovery timers on visibility/focus/resize restore, and adds a micro-nudge to reliably wake up upward pagination.

### v1.2.5
* Added automatic multi-page history recovery: when a locked prompt sits 20+ turns up and Gemini virtual-scroll resets the DOM to the latest 10 turns, the engine automatically triggers upward history fetches until the locked turn remounts and snaps right back to it.

### v1.2.4
* Fixed anchor candidate matching and scroll-container detection on the latest Gemini UI: resolves the true scrollable ancestor directly from the visible prompt/paragraph (including `document.scrollingElement`) with a native `scrollIntoView` fallback when virtual-scroll turns remount.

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
