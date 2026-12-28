// ==UserScript==
// @name         Gemini Dialog Box
// @namespace    https://github.com/grocg897/gemini-dialog-box
// @version      1.2.9
// @description  A minimal, refined floating navigator for Gemini Web with prompt jumping, search, copy/refill, strong Scroll Lock, and Pinned Anchors.
// @author       Grocg
// @match        https://gemini.google.com/*
// @grant        none
// @license      MIT
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';

  if (window.__GDB_INITIALIZED__) return;
  window.__GDB_INITIALIZED__ = true;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const STORAGE_KEYS = {
    POS: 'gdb_panel_pos_v1',
    COLLAPSED: 'gdb_panel_collapsed_v1',
    THEME: 'gdb_panel_theme_v1',
    PINS: 'gdb_pinned_items_v1',
  };

  const QUERY_SELECTORS = [
    'user-query',
    '[data-message-author-role="user"]',
    '.user-query-container',
    '.query-content',
  ];

  const PRIMARY_CHAT_SCROLLER_SELECTOR = 'infinite-scroller[data-test-id="chat-history-container"]';
  const MAIN_CHAT_AREA_SELECTOR =
    'bard-sidenav-content, chat-window, infinite-scroller[data-test-id="chat-history-container"], main';
  const SIDEBAR_SELECTOR =
    'side-navigation-v2, bard-sidenav-drawer, mat-sidenav, [role="navigation"], nav';
  const TURN_SELECTOR = '.conversation-container, user-query, model-response, [data-message-author-role]';
  const NESTED_SCROLLER_SKIP =
    'model-response, user-query, message-content, response-container, .response-container, .query-content, pre, code-block, table, rich-textarea, .ql-editor, [contenteditable="true"], textarea';
  const INPUT_AREA_SELECTOR =
    'rich-textarea, .ql-editor, [contenteditable="true"], textarea, input, input-area-v2, input-container, .input-area-container, .input-area';
  const DRIFT_EPSILON = 0.5;
  const USER_SCROLL_GRACE_MS = 380;
  const RECOVERY_IDLE_GRACE_MS = 600;

  // -------------------- TrustedHTML-Safe SVG Icon Builder (Pure DOM & SVG) --------------------
  const ICON_DEFS = {
    lockOpen: {
      size: 13.5,
      strokeWidth: 1.85,
      shapes: [
        ['rect', { x: '3', y: '11', width: '18', height: '11', rx: '2' }],
        ['path', { d: 'M7 11V7a5 5 0 0 1 9.9-1' }],
      ],
    },
    lockClosed: {
      size: 13.5,
      strokeWidth: 1.85,
      shapes: [
        ['rect', { x: '3', y: '11', width: '18', height: '11', rx: '2' }],
        ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }],
      ],
    },
    bottom: {
      size: 13.5,
      strokeWidth: 1.85,
      shapes: [
        ['path', { d: 'M12 5v11' }],
        ['path', { d: 'm7 11 5 5 5-5' }],
        ['path', { d: 'M5 19h14' }],
      ],
    },
    search: {
      size: 13.5,
      strokeWidth: 1.85,
      shapes: [
        ['circle', { cx: '11', cy: '11', r: '7' }],
        ['path', { d: 'm20 20-3.5-3.5' }],
      ],
    },
    clear: {
      size: 12,
      strokeWidth: 2,
      shapes: [
        ['path', { d: 'M18 6 6 18' }],
        ['path', { d: 'm6 6 12 12' }],
      ],
    },
    sun: {
      size: 13.5,
      strokeWidth: 1.85,
      shapes: [
        ['circle', { cx: '12', cy: '12', r: '4' }],
        ['path', { d: 'M12 2v2' }],
        ['path', { d: 'M12 20v2' }],
        ['path', { d: 'm4.93 4.93 1.41 1.41' }],
        ['path', { d: 'm17.66 17.66 1.41 1.41' }],
        ['path', { d: 'M2 12h2' }],
        ['path', { d: 'M20 12h2' }],
        ['path', { d: 'm6.34 17.66-1.41 1.41' }],
        ['path', { d: 'm19.07 4.93-1.41 1.41' }],
      ],
    },
    moon: {
      size: 13.5,
      strokeWidth: 1.85,
      shapes: [['path', { d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' }]],
    },
    minus: {
      size: 13.5,
      strokeWidth: 1.85,
      shapes: [['path', { d: 'M5 12h14' }]],
    },
    plus: {
      size: 13.5,
      strokeWidth: 1.85,
      shapes: [
        ['path', { d: 'M12 5v14' }],
        ['path', { d: 'M5 12h14' }],
      ],
    },
    pin: {
      size: 12,
      strokeWidth: 1.85,
      shapes: [
        ['path', { d: 'M12 17v5' }],
        ['path', { d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z' }],
      ],
    },
    pinFilled: {
      size: 12,
      strokeWidth: 1.5,
      fill: 'currentColor',
      shapes: [
        ['path', { d: 'M12 17v5' }],
        ['path', { d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z' }],
      ],
    },
    copy: {
      size: 12,
      strokeWidth: 1.85,
      shapes: [
        ['rect', { width: '13', height: '13', x: '9', y: '9', rx: '2' }],
        ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
      ],
    },
    refill: {
      size: 12,
      strokeWidth: 1.85,
      shapes: [
        ['polyline', { points: '9 14 4 9 9 4' }],
        ['path', { d: 'M20 20v-7a4 4 0 0 0-4-4H4' }],
      ],
    },
  };

  function createIcon(name) {
    const def = ICON_DEFS[name];
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(def.size));
    svg.setAttribute('height', String(def.size));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', def.fill || 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(def.strokeWidth));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    for (const [tag, attrs] of def.shapes) {
      const el = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
      }
      svg.appendChild(el);
    }
    return svg;
  }

  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (k === 'className') el.className = v;
        else if (k === 'textContent') el.textContent = v;
        else if (k === 'title') el.title = v;
        else if (k === 'type') el.type = v;
        else if (k === 'placeholder') el.placeholder = v;
        else if (k === 'id') el.id = v;
        else el.setAttribute(k, v);
      }
    }
    for (const child of children) {
      if (child == null) continue;
      el.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return el;
  }

  // -------------------- Native Scroll Descriptors --------------------
  const nativeScrollTopDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
  const nativeScrollTo = Element.prototype.scrollTo;
  const nativeScrollIntoView = Element.prototype.scrollIntoView;
  const nativeWindowScrollTo = window.scrollTo.bind(window);

  // -------------------- State --------------------
  const state = {
    prompts: [],
    activeIndex: -1,
    searchQuery: '',
    searchOpen: false,
    collapsed: localStorage.getItem(STORAGE_KEYS.COLLAPSED) === 'true',
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'auto',
    scrollLocked: false,
    lockedPositions: new Map(),
    lockedWindowY: 0,
    lockedAnchors: [],
    lockedAnchorText: '',
    lockedPromptCount: 0,
    resizeObserver: null,
    observedForLock: new Set(),
    observerRefreshPending: false,
    shadowRootsSeen: new Set(),
    scrollListenedTargets: new WeakSet(),
    lastShadowScanAt: 0,
    lockedContainer: null,
    recoveryLastProgressAt: 0,
    recoveryLastNudgeAt: 0,
    recoveryLastCount: 0,
    lastUserScrollAt: 0,
    isInternalJump: false,
    isRestoring: false,
    lockLoopRafId: null,
    lockIntervalId: null,
    currentPath: location.pathname,
    pinsMap: loadPinsMap(),
  };

  function loadPinsMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PINS);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function savePinsMap() {
    try {
      localStorage.setItem(STORAGE_KEYS.PINS, JSON.stringify(state.pinsMap));
    } catch {
      // ignore quota errors
    }
  }

  function getCurrentPins() {
    const key = location.pathname || '/';
    return Array.isArray(state.pinsMap[key]) ? state.pinsMap[key] : [];
  }

  function togglePin(promptKey, displayNum) {
    const pathKey = location.pathname || '/';
    const list = new Set(getCurrentPins());
    let pinned = false;
    if (list.has(promptKey)) {
      list.delete(promptKey);
      pinned = false;
    } else {
      list.add(promptKey);
      pinned = true;
    }
    state.pinsMap[pathKey] = Array.from(list);
    savePinsMap();
    renderList();
    showToast(pinned ? `Pinned #${displayNum}` : 'Unpinned');
  }

  // -------------------- Bulletproof Scroll Lock Engine --------------------
  function isInsidePanel(node) {
    const el = node && node.nodeType === 3 ? node.parentElement : node;
    return !!(el && el.nodeType === 1 && el.closest && el.closest('#gdb-root'));
  }

  function isInsideSidebar(node) {
    const el = node && node.nodeType === 3 ? node.parentElement : node;
    if (!el || el.nodeType !== 1 || !el.closest) return false;
    if (el.closest(MAIN_CHAT_AREA_SELECTOR)) return false;
    return !!el.closest(SIDEBAR_SELECTOR);
  }

  function getParentAcrossShadow(node) {
    if (!node) return null;
    if (node.parentElement) return node.parentElement;
    const root = node.getRootNode ? node.getRootNode() : null;
    return root && root.host ? root.host : null;
  }

  function containsAcrossShadow(ancestor, node) {
    for (let cur = node; cur; cur = getParentAcrossShadow(cur)) {
      if (cur === ancestor) return true;
    }
    return false;
  }

  function isInsideInputArea(node) {
    return !!(node && node.nodeType === 1 && node.closest && node.closest(INPUT_AREA_SELECTOR));
  }

  function isNestedContentScroller(el) {
    return !!(el && el.nodeType === 1 && el.closest && el.closest(NESTED_SCROLLER_SKIP));
  }

  function isExplicitChatScroller(el) {
    if (!el || el.nodeType !== 1 || isInsidePanel(el) || isInsideSidebar(el)) return false;
    if (!el.matches || !el.matches(PRIMARY_CHAT_SCROLLER_SELECTOR)) return false;
    const oy = window.getComputedStyle(el).overflowY;
    return oy === 'auto' || oy === 'scroll' || oy === 'overlay' || el.scrollTop !== 0;
  }

  function getExplicitChatScroller() {
    const direct = document.querySelector(PRIMARY_CHAT_SCROLLER_SELECTOR);
    if (isExplicitChatScroller(direct)) return direct;
    for (const root of state.shadowRootsSeen) {
      if (!root || !root.querySelector) continue;
      const inShadow = root.querySelector(PRIMARY_CHAT_SCROLLER_SELECTOR);
      if (isExplicitChatScroller(inShadow)) return inShadow;
    }
    return null;
  }

  function isScrollableElement(el) {
    if (!el || el.nodeType !== 1 || isInsidePanel(el) || isInsideSidebar(el)) return false;
    if (isExplicitChatScroller(el)) return true;
    if (el.scrollTop !== 0) return true;
    const style = window.getComputedStyle(el);
    const oy = style.overflowY;
    if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') return false;
    return el.scrollHeight > el.clientHeight + 4;
  }

  function collectAncestors(startEl, outSet) {
    for (let cur = startEl; cur; cur = getParentAcrossShadow(cur)) {
      if (cur.nodeType === 1 && isScrollableElement(cur)) {
        outSet.add(cur);
      }
    }
  }

  function scanScrollableTree(root, outSet) {
    if (!root || !root.querySelectorAll) return;
    const nodes = root.querySelectorAll('*');
    for (const el of nodes) {
      if (el.id === 'gdb-root') continue;
      if (isScrollableElement(el)) {
        outSet.add(el);
      }
      if (el.shadowRoot) {
        registerShadowRoot(el.shadowRoot);
        scanScrollableTree(el.shadowRoot, outSet);
      }
    }
  }

  function findChatScrollContainers() {
    const result = new Set();
    const explicit = getExplicitChatScroller();
    if (explicit) result.add(explicit);

    const anchors = document.querySelectorAll(
      'user-query, model-response, [data-message-author-role], infinite-scroller[data-test-id="chat-history-container"], infinite-scroller, chat-window'
    );
    for (const a of anchors) {
      collectAncestors(a, result);
    }

    const scope =
      document.querySelector('chat-window, bard-sidenav-content, main') || document.body;
    scanScrollableTree(scope, result);

    if (document.scrollingElement) {
      result.add(document.scrollingElement);
    }
    return Array.from(result);
  }

  function isRootScroller(el) {
    return !el || el === document.scrollingElement || el === document.documentElement || el === document.body;
  }

  // Walks up (crossing shadow boundaries) to the real chat scroller, prioritizing Gemini's chat-history-container
  // and skipping nested content scrollers (code blocks, tables, the input editor).
  function getScrollContainerFor(el) {
    let cur = getParentAcrossShadow(el);
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (isExplicitChatScroller(cur)) {
        return cur;
      }
      if (!isInsidePanel(cur) && !isInsideSidebar(cur) && !isNestedContentScroller(cur)) {
        const style = window.getComputedStyle(cur);
        const oy = style.overflowY;
        const canScroll =
          (oy === 'auto' || oy === 'scroll' || oy === 'overlay') &&
          cur.scrollHeight > cur.clientHeight + 2;
        if (canScroll || cur.scrollTop !== 0) {
          return cur;
        }
      }
      cur = getParentAcrossShadow(cur);
    }
    return getExplicitChatScroller() || document.scrollingElement || document.documentElement;
  }

  function getPrimaryScrollContainer() {
    const explicit = getExplicitChatScroller();
    if (explicit) return explicit;
    const seed =
      (state.prompts.find((p) => p.el && p.el.isConnected) || {}).el ||
      document.querySelector(QUERY_SELECTORS.join(', ')) ||
      document.querySelector('model-response');
    if (seed) {
      const c = getScrollContainerFor(seed);
      if (c) return c;
    }
    const all = findChatScrollContainers().filter(
      (el) => el !== document.scrollingElement && !isNestedContentScroller(el) && !isInsideInputArea(el)
    );
    if (all.length > 0) {
      all.sort((a, b) => b.scrollHeight - a.scrollHeight);
      return all[0];
    }
    return document.scrollingElement || document.documentElement;
  }

  function getContainerTop(container) {
    if (isRootScroller(container)) return 0;
    return container.getBoundingClientRect().top;
  }

  function getVisibleBounds(container) {
    if (isRootScroller(container)) return { top: 0, bottom: window.innerHeight };
    const r = container.getBoundingClientRect();
    return { top: Math.max(r.top, 0), bottom: Math.min(r.bottom, window.innerHeight) };
  }

  function isAtScrollEdge(container) {
    const el = isRootScroller(container) ? document.scrollingElement || document.documentElement : container;
    if (!el) return false;
    const max = Math.max(0, el.scrollHeight - el.clientHeight);
    if (max <= 0.5) return false;
    const pos = Math.abs(el.scrollTop);
    return pos <= 0.5 || pos >= max - 0.5;
  }

  function getAnchorFingerprint(el) {
    if (!el) return '';
    return (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 72);
  }

  function fingerprintMatches(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    return Math.min(a.length, b.length) >= 16 && (a.startsWith(b) || b.startsWith(a));
  }

  function getAnchorCandidates() {
    const set = new Set();
    for (const p of state.prompts) {
      if (p.el && p.el.isConnected) set.add(p.el);
    }
    const sel = [
      ...QUERY_SELECTORS,
      'model-response',
      'message-content',
      '[data-message-author-role]',
      '.response-container',
      'model-response p',
      'model-response li',
      'model-response pre',
      'model-response h1',
      'model-response h2',
      'model-response h3',
      'message-content p',
      'message-content li',
      'message-content pre',
      'main p',
      'main li',
    ].join(', ');
    document.querySelectorAll(sel).forEach((el) => {
      if (!isInsidePanel(el) && !isInsideSidebar(el) && !isInsideInputArea(el)) set.add(el);
    });
    return Array.from(set);
  }

  function isPageVisible() {
    return !document.hidden && document.visibilityState !== 'hidden' && window.innerHeight >= 100;
  }

  function countLivePrompts() {
    for (const sel of QUERY_SELECTORS) {
      const found = document.querySelectorAll(sel);
      if (found.length > 0) return found.length;
    }
    return state.prompts.length;
  }

  function makeAnchorRecord(el, container, kind) {
    return {
      el,
      container,
      offset: el.getBoundingClientRect().top - getContainerTop(container),
      fp: getAnchorFingerprint(el),
      kind,
    };
  }

  // Dual anchors: a fine paragraph-level anchor + its conversation-turn anchor (fallback when the paragraph is re-rendered)
  function captureVisibleAnchor(preferredContainer) {
    if (!isPageVisible()) return;
    const explicitScroller = getExplicitChatScroller();
    const chatScroller =
      explicitScroller ||
      (preferredContainer &&
      preferredContainer.isConnected &&
      !isNestedContentScroller(preferredContainer) &&
      !isInsideInputArea(preferredContainer)
        ? preferredContainer
        : getPrimaryScrollContainer());

    state.lockedAnchors = [];
    state.lockedAnchorText = '';
    state.lockedContainer = chatScroller || null;
    state.lockedPromptCount = countLivePrompts();

    const bounds = getVisibleBounds(chatScroller);
    const scopeToScroller = !!chatScroller && !isRootScroller(chatScroller);
    let best = null;
    let bestScore = Infinity;
    let bestTurn = null;
    let bestTurnScore = Infinity;

    for (const el of getAnchorCandidates()) {
      const r = el.getBoundingClientRect();
      if (r.height < 8 || r.width < 40) continue;
      if (r.bottom <= bounds.top + 8 || r.top >= bounds.bottom - 8) continue;
      if (scopeToScroller && !chatScroller.contains(el) && !containsAcrossShadow(chatScroller, el)) continue;
      if (getAnchorFingerprint(el).length < 4) continue;
      const delta = r.top - bounds.top;
      const score = delta >= 0 ? delta : -delta * 1.5;
      if (el.matches(TURN_SELECTOR)) {
        if (score < bestTurnScore) {
          bestTurnScore = score;
          bestTurn = el;
        }
      } else if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    const container = chatScroller || (best ? getScrollContainerFor(best) : null);
    const turnEl = (best && best.closest && best.closest(TURN_SELECTOR)) || bestTurn;
    if (best) state.lockedAnchors.push(makeAnchorRecord(best, container, 'fine'));
    if (turnEl && turnEl !== best && turnEl.isConnected) {
      state.lockedAnchors.push(makeAnchorRecord(turnEl, container, 'turn'));
    }
    if (state.lockedAnchors.length > 0) state.lockedAnchorText = state.lockedAnchors[0].fp;
    if (state.scrollLocked) scheduleLockObserverRefresh();
  }

  function reacquireAnchor(rec) {
    if (!rec || !rec.fp) return null;
    const wantTurn = rec.kind === 'turn';
    for (const el of getAnchorCandidates()) {
      if (wantTurn !== el.matches(TURN_SELECTOR)) continue;
      if (fingerprintMatches(getAnchorFingerprint(el), rec.fp)) {
        rec.el = el;
        rec.container = getScrollContainerFor(el);
        return el;
      }
    }
    return null;
  }

  function resolveActiveAnchor() {
    for (const rec of state.lockedAnchors) {
      if (rec.el && rec.el.isConnected) return rec;
    }
    for (const rec of state.lockedAnchors) {
      if (reacquireAnchor(rec)) return rec;
    }
    return null;
  }

  function measureAnchorDrift(rec) {
    if (!rec.container || !rec.container.isConnected) rec.container = getScrollContainerFor(rec.el);
    return rec.el.getBoundingClientRect().top - getContainerTop(rec.container) - rec.offset;
  }

  // -------- Shadow DOM coverage: scroll events are not composed, document-level CSS does not pierce shadow roots --------
  function ensureScrollListener(el) {
    if (!el || el.nodeType !== 1 || state.scrollListenedTargets.has(el)) return;
    const root = el.getRootNode ? el.getRootNode() : document;
    if (root === document || state.shadowRootsSeen.has(root)) return;
    state.scrollListenedTargets.add(el);
    el.addEventListener('scroll', handleAnyScroll, { passive: true });
  }

  function registerShadowRoot(root) {
    if (!root || state.shadowRootsSeen.has(root)) return;
    state.shadowRootsSeen.add(root);
    try {
      root.addEventListener('scroll', handleAnyScroll, { passive: true, capture: true });
    } catch {
      // ignore
    }
    if (state.scrollLocked) applyLockSheetToShadowRoot(root, true);
  }

  let lockSheet = null;
  function getLockSheet() {
    if (lockSheet) return lockSheet;
    try {
      lockSheet = new CSSStyleSheet();
      lockSheet.replaceSync(
        '*, :host { overflow-anchor: none !important; scroll-behavior: auto !important; scroll-snap-type: none !important; }'
      );
    } catch {
      lockSheet = null;
    }
    return lockSheet;
  }

  function applyLockSheetToShadowRoot(root, enabled) {
    const sheet = getLockSheet();
    if (!sheet || !root || !('adoptedStyleSheets' in root)) return;
    try {
      const list = Array.from(root.adoptedStyleSheets || []);
      const has = list.includes(sheet);
      if (enabled && !has) root.adoptedStyleSheets = [...list, sheet];
      else if (!enabled && has) root.adoptedStyleSheets = list.filter((s) => s !== sheet);
    } catch {
      // ignore
    }
  }

  // -------- Same-frame (after layout, before paint) correction via ResizeObserver --------
  function scheduleLockObserverRefresh() {
    if (state.observerRefreshPending) return;
    state.observerRefreshPending = true;
    setTimeout(() => {
      state.observerRefreshPending = false;
      if (state.scrollLocked) refreshLockResizeObserver();
    }, 0);
  }

  function refreshLockResizeObserver() {
    if (typeof ResizeObserver !== 'function' || !state.scrollLocked) return;
    if (!state.resizeObserver) {
      state.resizeObserver = new ResizeObserver(() => {
        if (!state.scrollLocked || Date.now() - state.lastUserScrollAt <= USER_SCROLL_GRACE_MS) return;
        enforceAllLockedPositions();
      });
    }
    const targets = new Set([document.documentElement]);
    const c = state.lockedContainer;
    if (c && c.nodeType === 1 && c.isConnected) {
      targets.add(c);
      const kids = Array.from(c.children);
      for (const k of kids) {
        targets.add(k);
        if (kids.length < 4) {
          for (const g of k.children) {
            targets.add(g);
            if (targets.size > 400) break;
          }
        }
        if (targets.size > 400) break;
      }
      if (c.querySelectorAll && targets.size <= 400) {
        for (const turn of c.querySelectorAll('.conversation-container')) {
          targets.add(turn);
          if (targets.size > 400) break;
        }
      }
    }
    for (const rec of state.lockedAnchors) {
      if (rec.el && rec.el.isConnected) targets.add(rec.el);
    }
    for (const t of state.observedForLock) {
      if (!targets.has(t)) state.resizeObserver.unobserve(t);
    }
    for (const t of targets) {
      if (!state.observedForLock.has(t)) state.resizeObserver.observe(t);
    }
    state.observedForLock = targets;
  }

  function captureAllScrollPositions() {
    state.lockedPositions.clear();
    const containers = findChatScrollContainers();
    for (const el of containers) {
      state.lockedPositions.set(el, el.scrollTop);
      ensureScrollListener(el);
    }
    state.lockedWindowY = window.scrollY;
    captureVisibleAnchor(getPrimaryScrollContainer());
    if (state.lockedContainer && !isRootScroller(state.lockedContainer)) {
      state.lockedPositions.set(state.lockedContainer, state.lockedContainer.scrollTop);
      ensureScrollListener(state.lockedContainer);
    }
  }

  // Strictly scopes state.isRestoring to a single atomic native scroll invocation — NEVER around dispatchEvent or callbacks
  function runNativeRestoreCall(fn) {
    state.isRestoring = true;
    try {
      return fn();
    } finally {
      state.isRestoring = false;
    }
  }

  function rawWindowScrollTo(left, top) {
    runNativeRestoreCall(() => {
      try {
        nativeWindowScrollTo({ left, top, behavior: 'instant' });
      } catch {
        nativeWindowScrollTo(left, top);
      }
    });
  }

  function instantSetScrollTop(el, top) {
    if (!el) return;
    if (Math.abs(el.scrollTop - top) <= 0.25) return;
    try {
      runNativeRestoreCall(() => nativeScrollTo.call(el, { top, behavior: 'instant' }));
    } catch {
      // fallback
    }
    if (Math.abs(el.scrollTop - top) > DRIFT_EPSILON) {
      runNativeRestoreCall(() => {
        if (nativeScrollTopDesc && nativeScrollTopDesc.set) {
          nativeScrollTopDesc.set.call(el, top);
        } else {
          el.scrollTop = top;
        }
      });
    }
  }

  // No 0/max clamping here: the browser clamps natively, and column-reverse scrollers use negative scrollTop
  function scrollContainerByDrift(container, drift) {
    if (!container || Math.abs(drift) <= DRIFT_EPSILON) return;
    if (isRootScroller(container)) {
      rawWindowScrollTo(window.scrollX, window.scrollY + drift);
      state.lockedWindowY = window.scrollY;
    } else {
      instantSetScrollTop(container, container.scrollTop + drift);
      state.lockedPositions.set(container, container.scrollTop);
    }
  }

  // scrollIntoView fallback that undoes collateral scrolling of overflow:hidden ancestors and the window
  function safeScrollIntoViewStart(el) {
    const saved = [];
    for (let cur = getParentAcrossShadow(el); cur; cur = getParentAcrossShadow(cur)) {
      if (cur.nodeType === 1 && !isRootScroller(cur)) saved.push([cur, cur.scrollTop, cur.scrollLeft]);
    }
    const winX = window.scrollX;
    const winY = window.scrollY;
    try {
      runNativeRestoreCall(() =>
        nativeScrollIntoView.call(el, { behavior: 'instant', block: 'start', inline: 'nearest' })
      );
      for (const [node, top, left] of saved) {
        if (node.scrollTop === top && node.scrollLeft === left) continue;
        const oy = window.getComputedStyle(node).overflowY;
        if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') {
          runNativeRestoreCall(() => nativeScrollTo.call(node, { top, left, behavior: 'instant' }));
        }
      }
      if (!isRootScroller(getScrollContainerFor(el)) && (window.scrollX !== winX || window.scrollY !== winY)) {
        rawWindowScrollTo(winX, winY);
      }
    } catch {
      // ignore
    }
  }

  function holdRawPositions() {
    for (const [el, savedTop] of state.lockedPositions.entries()) {
      if (!el.isConnected) {
        state.lockedPositions.delete(el);
        continue;
      }
      if (Math.abs(el.scrollTop - savedTop) > DRIFT_EPSILON) {
        instantSetScrollTop(el, savedTop);
      }
    }
    if (Math.abs(window.scrollY - state.lockedWindowY) > DRIFT_EPSILON) {
      rawWindowScrollTo(window.scrollX, state.lockedWindowY);
    }
  }

  function enforceAllLockedPositions() {
    if (!state.scrollLocked || state.isInternalJump || state.isRestoring) return;
    if (!isPageVisible()) return;

    const now = Date.now();
    const userScrolling = now - state.lastUserScrollAt <= USER_SCROLL_GRACE_MS;

    if (userScrolling) {
      state.recoveryLastProgressAt = 0;
      state.recoveryLastNudgeAt = 0;
      for (const el of state.lockedPositions.keys()) {
        if (!el.isConnected) {
          state.lockedPositions.delete(el);
          continue;
        }
        state.lockedPositions.set(el, el.scrollTop);
      }
      state.lockedWindowY = window.scrollY;
      captureVisibleAnchor(state.lockedContainer);
      return;
    }

    // 1. Anchor-first restoration: paragraph anchor first, conversation-turn anchor as seamless fallback
    const rec = resolveActiveAnchor();
    if (rec) {
      state.recoveryLastProgressAt = 0;
      state.recoveryLastNudgeAt = 0;
      let drift = measureAnchorDrift(rec);
      if (Math.abs(drift) > DRIFT_EPSILON) {
        scrollContainerByDrift(rec.container, drift);
        drift = measureAnchorDrift(rec);
        if (Math.abs(drift) > 6 && !isAtScrollEdge(rec.container)) {
          // The tracked container did not move the anchor: let the browser find the real scroller, then undo collateral scrolls
          safeScrollIntoViewStart(rec.el);
          rec.container = getScrollContainerFor(rec.el);
          drift = measureAnchorDrift(rec);
          if (Math.abs(drift) > DRIFT_EPSILON) {
            scrollContainerByDrift(rec.container, drift);
            drift = measureAnchorDrift(rec);
          }
        }
      }
      state.lockedContainer = rec.container;
      if (state.lockedContainer && !isRootScroller(state.lockedContainer)) {
        state.lockedPositions.set(state.lockedContainer, state.lockedContainer.scrollTop);
      } else {
        state.lockedWindowY = window.scrollY;
      }
      // The paragraph anchor was re-rendered away and the turn anchor restored the position: re-baseline a fresh paragraph anchor
      if (rec !== state.lockedAnchors[0] && Math.abs(drift) <= 1) {
        captureVisibleAnchor(state.lockedContainer);
      }
      return;
    }

    // 1b. Active multi-page history recovery — ONLY when Gemini virtual-scroll actually unmounted turns
    const promptCount = countLivePrompts();
    if (state.lockedAnchors.length > 0 && promptCount < state.lockedPromptCount) {
      if (now - state.lastUserScrollAt <= RECOVERY_IDLE_GRACE_MS) return;

      if (!state.recoveryLastProgressAt) {
        state.recoveryLastProgressAt = now;
        state.recoveryLastCount = promptCount;
      } else if (promptCount !== state.recoveryLastCount) {
        state.recoveryLastCount = promptCount;
        state.recoveryLastProgressAt = now;
      }

      // Keep nudging to top every 280ms while visible and Gemini is still loading older pages (stop after 6s without progress)
      if (now - state.recoveryLastProgressAt <= 6000 && now - state.recoveryLastNudgeAt >= 280) {
        state.recoveryLastNudgeAt = now;
        const explicitScroller = getExplicitChatScroller();
        const firstLivePrompt =
          state.prompts.find((p) => p.el && p.el.isConnected) ||
          { el: document.querySelector(QUERY_SELECTORS.join(', ')) };
        const recoveryContainer =
          explicitScroller ||
          (firstLivePrompt && firstLivePrompt.el && getScrollContainerFor(firstLivePrompt.el)) ||
          (state.lockedContainer && state.lockedContainer.isConnected ? state.lockedContainer : null) ||
          getPrimaryScrollContainer();

        if (recoveryContainer) {
          if (isRootScroller(recoveryContainer)) {
            if (window.scrollY <= 2) {
              rawWindowScrollTo(window.scrollX, 16);
              requestAnimationFrame(() => {
                if (!state.scrollLocked || !isPageVisible()) return;
                if (Date.now() - state.lastUserScrollAt <= RECOVERY_IDLE_GRACE_MS) return;
                rawWindowScrollTo(window.scrollX, 0);
              });
            } else {
              rawWindowScrollTo(window.scrollX, 0);
            }
          } else {
            if (recoveryContainer.scrollTop <= 2) {
              instantSetScrollTop(recoveryContainer, 16);
              requestAnimationFrame(() => {
                if (!state.scrollLocked || !isPageVisible()) return;
                if (Date.now() - state.lastUserScrollAt <= RECOVERY_IDLE_GRACE_MS) return;
                instantSetScrollTop(recoveryContainer, 0);
              });
            } else {
              instantSetScrollTop(recoveryContainer, 0);
            }
          }
        }
      }
      return;
    }

    // 2. Anchors lost by a re-render (not virtualization) or nothing tracked: hold the last good raw offsets, then re-anchor
    holdRawPositions();
    if (state.lockedAnchors.length > 0) {
      captureVisibleAnchor(state.lockedContainer);
    }
  }

  function startContinuousLockLoop() {
    if (!state.lockLoopRafId) {
      const tick = () => {
        if (!state.scrollLocked) {
          state.lockLoopRafId = null;
          return;
        }
        enforceAllLockedPositions();
        state.lockLoopRafId = requestAnimationFrame(tick);
      };
      state.lockLoopRafId = requestAnimationFrame(tick);
    }

    if (!state.lockIntervalId) {
      state.lockIntervalId = setInterval(() => {
        if (state.scrollLocked) enforceAllLockedPositions();
      }, 150);
    }
  }

  function stopContinuousLockLoop() {
    if (state.lockLoopRafId) {
      cancelAnimationFrame(state.lockLoopRafId);
      state.lockLoopRafId = null;
    }
    if (state.lockIntervalId) {
      clearInterval(state.lockIntervalId);
      state.lockIntervalId = null;
    }
  }

  function isUserEditableTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    const tag = target.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      target.isContentEditable ||
      !!target.closest('[contenteditable="true"], rich-textarea, #gdb-root')
    );
  }

  function attachUserIntentListeners() {
    const onManualScrollIntent = (e) => {
      if (!state.scrollLocked) return;
      const target = (e.composedPath && e.composedPath()[0]) || e.target;
      if (isInsidePanel(target) || isInsideSidebar(target)) return;
      state.lastUserScrollAt = Date.now();
    };

    window.addEventListener('wheel', onManualScrollIntent, { passive: true, capture: true });
    window.addEventListener('touchmove', onManualScrollIntent, { passive: true, capture: true });

    window.addEventListener(
      'focusin',
      (e) => {
        if (!state.scrollLocked) return;
        const target = (e.composedPath && e.composedPath()[0]) || e.target;
        if (isInsidePanel(target)) return;
        state.lastUserScrollAt = 0;
        enforceAllLockedPositions();
      },
      { passive: true, capture: true }
    );

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!state.scrollLocked) return;
        const target = (e.composedPath && e.composedPath()[0]) || e.target;
        if (isInsidePanel(target) || isInsideSidebar(target)) return;

        const clickedInteractive =
          target &&
          target.closest &&
          target.closest('button, [role="button"], rich-textarea, [contenteditable="true"], textarea');
        if (clickedInteractive) {
          state.lastUserScrollAt = 0;
          return;
        }

        if (target && target.nodeType === 1 && isScrollableElement(target)) {
          const rect = target.getBoundingClientRect();
          if (e.clientX >= rect.left + target.clientWidth) {
            state.lastUserScrollAt = Date.now();
          }
        }
      },
      { passive: true, capture: true }
    );

    window.addEventListener(
      'keydown',
      (e) => {
        if (!state.scrollLocked) return;
        const target = (e.composedPath && e.composedPath()[0]) || e.target;

        if (e.key === 'Enter' && !e.shiftKey && isUserEditableTarget(target) && !isInsidePanel(target)) {
          state.lastUserScrollAt = 0;
          enforceAllLockedPositions();
          return;
        }

        if (isUserEditableTarget(target)) return;
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
          state.lastUserScrollAt = Date.now();
        }
      },
      { passive: true, capture: true }
    );

    const onWindowRestore = () => {
      if (!state.scrollLocked || !isPageVisible()) return;
      state.lastUserScrollAt = 0;
      state.recoveryLastProgressAt = 0;
      state.recoveryLastNudgeAt = 0;
      enforceAllLockedPositions();
      requestAnimationFrame(() => {
        enforceAllLockedPositions();
        requestAnimationFrame(enforceAllLockedPositions);
      });
      [80, 250, 600, 1000, 1500].forEach((ms) => setTimeout(enforceAllLockedPositions, ms));
    };

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) onWindowRestore();
    });
    window.addEventListener('focus', onWindowRestore);
    window.addEventListener('pageshow', onWindowRestore);
    window.addEventListener('resize', () => {
      if (!state.scrollLocked || !isPageVisible()) return;
      state.lastUserScrollAt = 0;
      state.recoveryLastProgressAt = 0;
      enforceAllLockedPositions();
      requestAnimationFrame(enforceAllLockedPositions);
      setTimeout(enforceAllLockedPositions, 60);
      setTimeout(enforceAllLockedPositions, 220);
    });
  }

  function patchNativeScrollMethods() {
    const origScrollIntoView = Element.prototype.scrollIntoView;
    const origScrollIntoViewIfNeeded = Element.prototype.scrollIntoViewIfNeeded;
    const origScroll = Element.prototype.scroll;
    const origScrollBy = Element.prototype.scrollBy;
    const origWindowScroll = window.scroll.bind(window);
    const origWindowScrollBy = window.scrollBy.bind(window);
    const origFocus = HTMLElement.prototype.focus;

    const shouldBlock = (el) =>
      state.scrollLocked &&
      !state.isInternalJump &&
      !state.isRestoring &&
      !isInsidePanel(el) &&
      !isInsideSidebar(el) &&
      !isInsideInputArea(el) &&
      Date.now() - state.lastUserScrollAt > USER_SCROLL_GRACE_MS;

    const shouldBlockWindow = () =>
      state.scrollLocked &&
      !state.isInternalJump &&
      !state.isRestoring &&
      Date.now() - state.lastUserScrollAt > USER_SCROLL_GRACE_MS;

    Element.prototype.scrollIntoView = function (...args) {
      if (state.scrollLocked && !state.isInternalJump && !isInsidePanel(this)) return;
      return origScrollIntoView.apply(this, args);
    };

    if (typeof origScrollIntoViewIfNeeded === 'function') {
      Element.prototype.scrollIntoViewIfNeeded = function (...args) {
        if (state.scrollLocked && !state.isInternalJump && !isInsidePanel(this)) return;
        return origScrollIntoViewIfNeeded.apply(this, args);
      };
    }

    Element.prototype.scrollTo = function (...args) {
      if (shouldBlock(this)) return;
      return nativeScrollTo.apply(this, args);
    };

    Element.prototype.scroll = function (...args) {
      if (shouldBlock(this)) return;
      return origScroll.apply(this, args);
    };

    Element.prototype.scrollBy = function (...args) {
      if (shouldBlock(this)) return;
      return origScrollBy.apply(this, args);
    };

    window.scrollTo = function (...args) {
      if (shouldBlockWindow()) return;
      return nativeWindowScrollTo(...args);
    };

    window.scroll = function (...args) {
      if (shouldBlockWindow()) return;
      return origWindowScroll(...args);
    };

    window.scrollBy = function (...args) {
      if (shouldBlockWindow()) return;
      return origWindowScrollBy(...args);
    };

    HTMLElement.prototype.focus = function (options) {
      if (state.scrollLocked && !state.isInternalJump && !isInsidePanel(this)) {
        if (options && typeof options === 'object') {
          return origFocus.call(this, Object.assign({}, options, { preventScroll: true }));
        }
        return origFocus.call(this, { preventScroll: true });
      }
      return origFocus.apply(this, arguments);
    };

    if (nativeScrollTopDesc && nativeScrollTopDesc.configurable && nativeScrollTopDesc.set) {
      try {
        Object.defineProperty(Element.prototype, 'scrollTop', {
          configurable: true,
          enumerable: nativeScrollTopDesc.enumerable,
          get: nativeScrollTopDesc.get,
          set(val) {
            if (shouldBlock(this)) return;
            return nativeScrollTopDesc.set.call(this, val);
          },
        });
      } catch {
        // ignore if restricted
      }
    }
  }

  function handleAnyScroll(e) {
    if (!state.scrollLocked || state.isInternalJump || state.isRestoring) return;
    const rawTarget = (e.composedPath && e.composedPath()[0]) || e.target;
    const target = rawTarget === document ? document.scrollingElement : rawTarget;
    if (!target || target.nodeType !== 1 || isInsidePanel(target) || isInsideSidebar(target) || isInsideInputArea(target)) return;

    const now = Date.now();
    if (now - state.lastUserScrollAt <= USER_SCROLL_GRACE_MS) {
      state.lockedPositions.set(target, target.scrollTop);
      state.lockedWindowY = window.scrollY;
      captureVisibleAnchor(target !== document.scrollingElement ? target : undefined);
      return;
    }

    enforceAllLockedPositions();
  }

  function setScrollLock(enabled, silent = false) {
    if (enabled) {
      state.scrollLocked = true;
      captureAllScrollPositions();
      state.lastUserScrollAt = 0;
      document.documentElement.classList.toggle('gdb-scroll-locked', true);
      state.shadowRootsSeen.forEach((root) => applyLockSheetToShadowRoot(root, true));
      refreshLockResizeObserver();
      startContinuousLockLoop();
    } else {
      state.scrollLocked = false;
      stopContinuousLockLoop();
      if (state.resizeObserver) state.resizeObserver.disconnect();
      state.observedForLock = new Set();
      document.documentElement.classList.toggle('gdb-scroll-locked', false);
      state.shadowRootsSeen.forEach((root) => applyLockSheetToShadowRoot(root, false));
      state.lockedPositions.clear();
      state.lockedAnchors = [];
      state.lockedAnchorText = '';
      state.lockedContainer = null;
      state.lockedPromptCount = 0;
      state.recoveryLastProgressAt = 0;
      state.recoveryLastNudgeAt = 0;
      state.recoveryLastCount = 0;
    }

    updateLockUI();
    if (!silent) {
      showToast(enabled ? 'Scroll position locked' : 'Scroll unlocked');
    }
  }

  function jumpToElement(el, index) {
    if (!el || !el.isConnected) return;
    state.isInternalJump = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    state.activeIndex = index;

    // Highlight the actual message bubble gently instead of a harsh full-width box
    const bubble =
      el.querySelector('.user-query-bubble-with-background, .query-text, [class*="query-bubble"]') || el;
    bubble.classList.add('gdb-flash-highlight');
    setTimeout(() => bubble.classList.remove('gdb-flash-highlight'), 1100);

    setTimeout(() => {
      if (state.scrollLocked) {
        captureAllScrollPositions();
      }
      state.isInternalJump = false;
    }, 650);

    renderList();
  }

  function jumpToBottom() {
    const container = getPrimaryScrollContainer();
    if (!container) return;
    state.isInternalJump = true;
    nativeScrollTo.call(container, { top: container.scrollHeight, behavior: 'smooth' });
    setTimeout(() => {
      if (state.scrollLocked) {
        captureAllScrollPositions();
      }
      state.isInternalJump = false;
    }, 650);
    showToast('Jumped to latest reply');
  }

  // -------------------- Accurate Prompt Text Extraction --------------------
  function cleanPromptString(raw) {
    return (raw || '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(?:You said|你说|你說)\s*[:：]?\s*/i, '')
      .trim();
  }

  function extractPromptText(el) {
    // 1. Prefer Gemini's dedicated prompt text nodes directly (never strips text inside bubbles)
    const directTextSelectors = [
      '.query-text-line',
      '.query-text',
      '[data-test-id="user-query-text"]',
      '.user-query-text',
      '.query-content p',
    ];
    for (const sel of directTextSelectors) {
      const found = Array.from(el.querySelectorAll(sel));
      if (found.length > 0) {
        const joined = cleanPromptString(found.map((n) => n.textContent || '').join(' '));
        if (joined) return joined;
      }
    }

    // 2. Fallback: clone & strip only screen-reader / icon / file-card chrome (NEVER strip generic buttons or aria-hidden wrappers)
    const clone = el.cloneNode(true);
    clone
      .querySelectorAll(
        'mat-icon, svg, .cdk-visually-hidden, .sr-only, .visually-hidden, user-query-file-carousel, user-query-file-preview, [data-test-id="uploaded-file"], .file-preview-container, .edit-button, [aria-label="Edit"], [aria-label="修改"]'
      )
      .forEach((n) => n.remove());

    const fallbackText = cleanPromptString(clone.textContent);
    if (fallbackText) return fallbackText;

    // 3. Only if the user genuinely sent media/files with zero text
    const hasUploadedImg = !!el.querySelector(
      'user-query-file-preview img, user-query-file-carousel img, img[src^="blob:"], img[src*="lh3.googleusercontent"], img[src*="googleusercontent.com/gg"]'
    );
    const hasUploadedFile = !!el.querySelector(
      'user-query-file-preview, user-query-file-carousel, [data-test-id="uploaded-file"]'
    );
    if (hasUploadedImg) return '[Image]';
    if (hasUploadedFile) return '[Attachment]';
    return '';
  }

  function makePromptKey(index, text) {
    return `${index}::${text.slice(0, 48)}`;
  }

  function scanPrompts() {
    let nodes = [];
    for (const sel of QUERY_SELECTORS) {
      const found = Array.from(document.querySelectorAll(sel));
      if (found.length > 0) {
        nodes = found;
        break;
      }
    }

    nodes = nodes.filter((el) => !nodes.some((other) => other !== el && other.contains(el)));

    const total = nodes.length;
    const nextPrompts = nodes
      .map((el, idx) => {
        const text = extractPromptText(el);
        return {
          index: idx,
          text: text || `Message #${total - idx}`,
          el,
          key: makePromptKey(idx, text),
        };
      })
      .filter((item) => item.text.length > 0);

    const changed =
      nextPrompts.length !== state.prompts.length ||
      nextPrompts.some((p, i) => !state.prompts[i] || state.prompts[i].text !== p.text);

    state.prompts = nextPrompts;
    if (changed) {
      renderList();
    }
  }

  function fillInputBox(text) {
    const editors = [
      '.ql-editor[contenteditable="true"]',
      'rich-textarea [contenteditable="true"]',
      '[contenteditable="true"][role="textbox"]',
      'textarea',
    ];
    for (const sel of editors) {
      const box = document.querySelector(sel);
      if (box) {
        box.focus();
        if (box.tagName === 'TEXTAREA') {
          box.value = text;
          box.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          box.textContent = text;
          box.dispatchEvent(new InputEvent('input', { bubbles: true, data: text }));
        }
        showToast('Filled into input box');
        return;
      }
    }
    showToast('Input not found; copied instead');
    copyText(text);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast('Copied prompt'),
        () => fallbackCopy(text)
      );
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('Copied prompt');
  }

  // -------------------- Refined Minimalist Glass UI --------------------
  function injectStyles() {
    if (document.getElementById('gdb-styles')) return;
    const style = document.createElement('style');
    style.id = 'gdb-styles';
    style.textContent = `
      html.gdb-scroll-locked,
      html.gdb-scroll-locked * {
        overflow-anchor: none !important;
        scroll-behavior: auto !important;
        scroll-snap-type: none !important;
      }

      #gdb-root {
        --gdb-bg: rgba(255, 255, 255, 0.82);
        --gdb-surface: rgba(15, 23, 42, 0.042);
        --gdb-surface-hover: rgba(15, 23, 42, 0.075);
        --gdb-border: rgba(15, 23, 42, 0.075);
        --gdb-divider: rgba(15, 23, 42, 0.055);
        --gdb-inner-highlight: rgba(255, 255, 255, 0.9);
        --gdb-text: #111827;
        --gdb-text-secondary: #374151;
        --gdb-muted: #6b7280;
        --gdb-muted-soft: #9ca3af;
        --gdb-accent: #1a73e8;
        --gdb-accent-soft: rgba(26, 115, 232, 0.085);
        --gdb-lock-bg: rgba(245, 158, 11, 0.11);
        --gdb-lock-border: rgba(217, 119, 6, 0.28);
        --gdb-lock-text: #b45309;
        --gdb-lock-track: rgba(15, 23, 42, 0.14);
        --gdb-lock-track-on: #d97706;
        --gdb-pin-accent: #0d9488;
        --gdb-pin-bg: rgba(13, 148, 136, 0.055);
        --gdb-action-bg: rgba(255, 255, 255, 0.96);
        --gdb-shadow: 0 16px 40px -12px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04);

        position: fixed;
        top: 84px;
        right: 20px;
        width: 254px;
        max-height: 70vh;
        display: flex;
        flex-direction: column;
        background: var(--gdb-bg);
        color: var(--gdb-text);
        border: 1px solid var(--gdb-border);
        border-radius: 18px;
        box-shadow: var(--gdb-shadow), inset 0 1px 0 var(--gdb-inner-highlight);
        backdrop-filter: blur(24px) saturate(190%);
        -webkit-backdrop-filter: blur(24px) saturate(190%);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", Roboto, sans-serif;
        font-size: 12.5px;
        -webkit-font-smoothing: antialiased;
        z-index: 99999;
        user-select: none;
        transition: box-shadow 0.2s ease, border-color 0.2s ease;
      }

      #gdb-root.gdb-dark {
        --gdb-bg: rgba(24, 26, 32, 0.84);
        --gdb-surface: rgba(255, 255, 255, 0.055);
        --gdb-surface-hover: rgba(255, 255, 255, 0.095);
        --gdb-border: rgba(255, 255, 255, 0.09);
        --gdb-divider: rgba(255, 255, 255, 0.06);
        --gdb-inner-highlight: rgba(255, 255, 255, 0.065);
        --gdb-text: #f3f4f6;
        --gdb-text-secondary: #d1d5db;
        --gdb-muted: #9ca3af;
        --gdb-muted-soft: #6b7280;
        --gdb-accent: #8ab4f8;
        --gdb-accent-soft: rgba(138, 180, 248, 0.13);
        --gdb-lock-bg: rgba(251, 191, 36, 0.13);
        --gdb-lock-border: rgba(251, 191, 36, 0.3);
        --gdb-lock-text: #fbbf24;
        --gdb-lock-track: rgba(255, 255, 255, 0.16);
        --gdb-lock-track-on: #f59e0b;
        --gdb-pin-accent: #2dd4bf;
        --gdb-pin-bg: rgba(45, 212, 191, 0.08);
        --gdb-action-bg: rgba(32, 35, 44, 0.96);
        --gdb-shadow: 0 20px 48px -12px rgba(0, 0, 0, 0.58), 0 4px 12px rgba(0, 0, 0, 0.26);
      }

      #gdb-root.gdb-collapsed {
        width: auto;
        max-height: none;
        border-radius: 999px;
      }

      #gdb-root.gdb-collapsed .gdb-body,
      #gdb-root.gdb-collapsed .gdb-lock-wrap,
      #gdb-root.gdb-collapsed .gdb-search-wrap {
        display: none;
      }

      .gdb-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 10px 9px 7px 14px;
        cursor: move;
      }

      #gdb-root.gdb-collapsed .gdb-header {
        padding: 6px 7px 6px 13px;
      }

      .gdb-title-wrap {
        display: flex;
        align-items: center;
        gap: 6px;
        font-weight: 600;
        font-size: 12.5px;
        letter-spacing: -0.015em;
        color: var(--gdb-text);
        white-space: nowrap;
      }

      .gdb-status-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--gdb-lock-track-on);
        box-shadow: 0 0 0 3px var(--gdb-lock-bg);
        display: none;
      }

      #gdb-root.is-locked-root .gdb-status-dot {
        display: inline-block;
      }

      .gdb-count {
        font-size: 11px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--gdb-muted-soft);
      }

      .gdb-header-actions {
        display: flex;
        align-items: center;
        gap: 1px;
      }

      .gdb-icon-btn {
        border: none;
        background: transparent;
        color: var(--gdb-muted);
        width: 26px;
        height: 26px;
        border-radius: 8px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        transition: background 0.15s ease, color 0.15s ease;
      }

      .gdb-icon-btn:hover,
      .gdb-icon-btn.is-active-tool {
        background: var(--gdb-surface-hover);
        color: var(--gdb-text);
      }

      .gdb-lock-wrap {
        padding: 0 10px 8px;
      }

      .gdb-lock-pill {
        width: 100%;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 10px;
        border-radius: 10px;
        border: 1px solid transparent;
        background: var(--gdb-surface);
        color: var(--gdb-text-secondary);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
      }

      .gdb-lock-pill:hover {
        background: var(--gdb-surface-hover);
        color: var(--gdb-text);
      }

      .gdb-lock-pill.is-locked {
        background: var(--gdb-lock-bg);
        border-color: var(--gdb-lock-border);
        color: var(--gdb-lock-text);
        font-weight: 600;
      }

      .gdb-lock-left {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .gdb-switch {
        position: relative;
        width: 28px;
        height: 16px;
        border-radius: 999px;
        background: var(--gdb-lock-track);
        transition: background 0.18s ease;
        flex-shrink: 0;
      }

      .gdb-switch::after {
        content: '';
        position: absolute;
        top: 2px;
        left: 2px;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
        transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .gdb-lock-pill.is-locked .gdb-switch {
        background: var(--gdb-lock-track-on);
      }

      .gdb-lock-pill.is-locked .gdb-switch::after {
        transform: translateX(12px);
      }

      .gdb-search-wrap {
        display: none;
        padding: 0 10px 8px;
      }

      .gdb-search-wrap.is-open {
        display: block;
      }

      .gdb-search-box {
        position: relative;
        display: flex;
        align-items: center;
      }

      .gdb-search-icon {
        position: absolute;
        left: 9px;
        color: var(--gdb-muted-soft);
        display: inline-flex;
        pointer-events: none;
      }

      .gdb-search {
        width: 100%;
        height: 28px;
        box-sizing: border-box;
        padding: 0 24px 0 27px;
        border-radius: 9px;
        border: 1px solid var(--gdb-border);
        background: var(--gdb-surface);
        color: var(--gdb-text);
        font-size: 12px;
        outline: none;
        transition: border-color 0.15s ease, background 0.15s ease;
      }

      .gdb-search::placeholder {
        color: var(--gdb-muted-soft);
      }

      .gdb-search:focus {
        border-color: var(--gdb-accent);
        background: transparent;
      }

      .gdb-search-clear {
        position: absolute;
        right: 4px;
        width: 20px;
        height: 20px;
        border: none;
        background: transparent;
        color: var(--gdb-muted);
        border-radius: 6px;
        cursor: pointer;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 0;
      }

      .gdb-search-clear.visible {
        display: inline-flex;
      }

      .gdb-search-clear:hover {
        background: var(--gdb-surface-hover);
        color: var(--gdb-text);
      }

      .gdb-body {
        overflow-y: auto;
        padding: 4px 8px 10px;
        border-top: 1px solid var(--gdb-divider);
        flex: 1;
        min-height: 44px;
        scrollbar-width: thin;
        scrollbar-color: var(--gdb-border) transparent;
      }

      .gdb-body::-webkit-scrollbar {
        width: 3.5px;
      }

      .gdb-body::-webkit-scrollbar-track {
        background: transparent;
      }

      .gdb-body::-webkit-scrollbar-thumb {
        background: var(--gdb-border);
        border-radius: 999px;
      }

      .gdb-section-label {
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.05em;
        color: var(--gdb-muted-soft);
        padding: 5px 8px 3px;
      }

      .gdb-item {
        position: relative;
        display: flex;
        align-items: center;
        gap: 8px;
        height: 30px;
        padding: 0 8px;
        border-radius: 8px;
        cursor: pointer;
        transition: background 0.13s ease;
        margin-bottom: 1px;
      }

      .gdb-item:hover {
        background: var(--gdb-surface);
      }

      .gdb-item.is-active {
        background: var(--gdb-accent-soft);
      }

      .gdb-item.is-active::before {
        content: '';
        position: absolute;
        left: 0;
        top: 6px;
        bottom: 6px;
        width: 2.5px;
        border-radius: 999px;
        background: var(--gdb-accent);
      }

      .gdb-item.is-pinned {
        background: var(--gdb-pin-bg);
      }

      .gdb-item-idx {
        font-size: 10.5px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--gdb-muted-soft);
        min-width: 16px;
        flex-shrink: 0;
      }

      .gdb-item.is-active .gdb-item-idx,
      .gdb-item:hover .gdb-item-idx {
        color: var(--gdb-accent);
      }

      .gdb-item.is-pinned .gdb-item-idx {
        color: var(--gdb-pin-accent);
      }

      .gdb-item-text {
        flex: 1;
        font-size: 12.5px;
        line-height: 1.3;
        color: var(--gdb-text-secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .gdb-item.is-active .gdb-item-text,
      .gdb-item:hover .gdb-item-text {
        color: var(--gdb-text);
      }

      .gdb-item-actions {
        position: absolute;
        right: 4px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        align-items: center;
        gap: 1px;
        padding: 2px;
        border-radius: 7px;
        background: var(--gdb-action-bg);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        border: 1px solid var(--gdb-border);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.13s ease;
      }

      .gdb-item:hover .gdb-item-actions {
        opacity: 1;
        pointer-events: auto;
      }

      .gdb-mini-btn {
        border: none;
        background: transparent;
        color: var(--gdb-muted);
        width: 21px;
        height: 21px;
        border-radius: 5px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        transition: background 0.12s ease, color 0.12s ease;
      }

      .gdb-mini-btn:hover {
        background: var(--gdb-surface-hover);
        color: var(--gdb-text);
      }

      .gdb-mini-btn.pinned-active {
        color: var(--gdb-pin-accent);
      }

      .gdb-empty {
        text-align: center;
        color: var(--gdb-muted-soft);
        padding: 18px 8px;
        font-size: 12px;
      }

      .gdb-flash-highlight {
        box-shadow: 0 0 0 2px rgba(26, 115, 232, 0.45) !important;
        transition: box-shadow 0.25s ease;
      }

      #gdb-toast {
        position: fixed;
        bottom: 24px;
        right: 24px;
        background: rgba(17, 24, 39, 0.88);
        color: #f9fafb;
        padding: 7px 13px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 500;
        backdrop-filter: blur(12px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        z-index: 100000;
        opacity: 0;
        transform: translateY(6px);
        pointer-events: none;
        transition: opacity 0.18s ease, transform 0.18s ease;
      }

      #gdb-toast.show {
        opacity: 1;
        transform: translateY(0);
      }
    `;
    document.head.appendChild(style);
  }

  let rootEl, listEl, countBadgeEl, lockBtnEl, lockLeftEl, collapseBtnEl, themeBtnEl, searchToggleBtnEl, searchWrapEl, searchInputEl, searchClearEl, toastEl, toastTimer;

  function showToast(msg) {
    if (!toastEl) {
      toastEl = h('div', { id: 'gdb-toast' });
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }

  function detectDarkTheme() {
    if (state.theme === 'dark') return true;
    if (state.theme === 'light') return false;
    const bg = window.getComputedStyle(document.body).backgroundColor;
    const match = bg.match(/\d+/g);
    if (match && match.length >= 3) {
      const lum = 0.299 * +match[0] + 0.587 * +match[1] + 0.114 * +match[2];
      return lum < 128;
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function applyTheme() {
    if (!rootEl) return;
    const isDark = detectDarkTheme();
    rootEl.classList.toggle('gdb-dark', isDark);
    if (themeBtnEl) {
      themeBtnEl.replaceChildren(createIcon(isDark ? 'sun' : 'moon'));
    }
  }

  function updateLockUI() {
    if (!lockBtnEl || !lockLeftEl || !rootEl) return;
    rootEl.classList.toggle('is-locked-root', state.scrollLocked);
    lockBtnEl.classList.toggle('is-locked', state.scrollLocked);
    lockLeftEl.replaceChildren(
      createIcon(state.scrollLocked ? 'lockClosed' : 'lockOpen'),
      h('span', { textContent: state.scrollLocked ? 'Position Locked' : 'Lock Position' })
    );
    lockBtnEl.title = state.scrollLocked ? 'Click to unlock scroll (Alt + L)' : 'Prevent auto-scroll on new replies (Alt + L)';
  }

  function toggleSearch(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !state.searchOpen;
    state.searchOpen = next;
    searchWrapEl.classList.toggle('is-open', next);
    searchToggleBtnEl.classList.toggle('is-active-tool', next);
    if (next) {
      if (state.collapsed) toggleCollapse();
      searchInputEl.focus();
    } else if (state.searchQuery) {
      searchInputEl.value = '';
      state.searchQuery = '';
      searchClearEl.classList.remove('visible');
      renderList();
    }
  }

  function buildPanel() {
    if (document.getElementById('gdb-root')) return;

    rootEl = h('div', { id: 'gdb-root' });
    if (state.collapsed) rootEl.classList.add('gdb-collapsed');

    try {
      const savedPos = JSON.parse(localStorage.getItem(STORAGE_KEYS.POS) || 'null');
      if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
        const clampedLeft = Math.min(Math.max(8, savedPos.left), window.innerWidth - 120);
        const clampedTop = Math.min(Math.max(8, savedPos.top), window.innerHeight - 60);
        rootEl.style.left = `${clampedLeft}px`;
        rootEl.style.top = `${clampedTop}px`;
        rootEl.style.right = 'auto';
      }
    } catch {
      // ignore
    }

    countBadgeEl = h('span', { className: 'gdb-count', id: 'gdb-count', textContent: '0' });
    searchToggleBtnEl = h(
      'button',
      { className: 'gdb-icon-btn', id: 'gdb-search-toggle', title: 'Filter prompts (Alt + F)' },
      createIcon('search')
    );
    const bottomBtn = h(
      'button',
      { className: 'gdb-icon-btn', id: 'gdb-bottom-btn', title: 'Jump to latest reply' },
      createIcon('bottom')
    );
    themeBtnEl = h(
      'button',
      { className: 'gdb-icon-btn', id: 'gdb-theme-btn', title: 'Toggle theme' },
      createIcon('moon')
    );
    collapseBtnEl = h(
      'button',
      { className: 'gdb-icon-btn', id: 'gdb-collapse-btn', title: 'Collapse / Expand (Alt + P)' },
      createIcon(state.collapsed ? 'plus' : 'minus')
    );

    const header = h(
      'div',
      { className: 'gdb-header', id: 'gdb-drag-handle' },
      h(
        'div',
        { className: 'gdb-title-wrap', title: 'Gemini Dialog Box v1.2.9 (Alt+L Lock · Alt+↑↓ Jump · Alt+F Search · Alt+P Collapse)' },
        h('span', { className: 'gdb-status-dot', title: 'Scroll locked' }),
        h('span', { textContent: 'Outline' }),
        countBadgeEl
      ),
      h('div', { className: 'gdb-header-actions' }, searchToggleBtnEl, bottomBtn, themeBtnEl, collapseBtnEl)
    );

    lockLeftEl = h('span', { className: 'gdb-lock-left' });
    lockBtnEl = h(
      'button',
      { className: 'gdb-lock-pill', id: 'gdb-lock-btn' },
      lockLeftEl,
      h('span', { className: 'gdb-switch' })
    );
    const lockWrap = h('div', { className: 'gdb-lock-wrap' }, lockBtnEl);

    searchInputEl = h('input', {
      className: 'gdb-search',
      id: 'gdb-search-input',
      type: 'text',
      placeholder: 'Filter prompts...',
    });
    searchClearEl = h(
      'button',
      { className: 'gdb-search-clear', id: 'gdb-search-clear', title: 'Clear' },
      createIcon('clear')
    );
    searchWrapEl = h(
      'div',
      { className: 'gdb-search-wrap' },
      h(
        'div',
        { className: 'gdb-search-box' },
        h('span', { className: 'gdb-search-icon' }, createIcon('search')),
        searchInputEl,
        searchClearEl
      )
    );

    listEl = h('div', { className: 'gdb-body', id: 'gdb-list' });

    rootEl.append(header, lockWrap, searchWrapEl, listEl);
    document.body.appendChild(rootEl);

    lockBtnEl.addEventListener('click', () => setScrollLock(!state.scrollLocked));
    bottomBtn.addEventListener('click', jumpToBottom);
    searchToggleBtnEl.addEventListener('click', () => toggleSearch());

    themeBtnEl.addEventListener('click', () => {
      const next = detectDarkTheme() ? 'light' : 'dark';
      state.theme = next;
      localStorage.setItem(STORAGE_KEYS.THEME, next);
      applyTheme();
    });

    collapseBtnEl.addEventListener('click', toggleCollapse);

    searchInputEl.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim().toLowerCase();
      searchClearEl.classList.toggle('visible', state.searchQuery.length > 0);
      renderList();
    });

    searchInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        toggleSearch(false);
      }
    });

    searchClearEl.addEventListener('click', () => {
      searchInputEl.value = '';
      state.searchQuery = '';
      searchClearEl.classList.remove('visible');
      renderList();
      searchInputEl.focus();
    });

    setupDrag(header);
    applyTheme();
    updateLockUI();
  }

  function toggleCollapse() {
    state.collapsed = !state.collapsed;
    localStorage.setItem(STORAGE_KEYS.COLLAPSED, String(state.collapsed));
    rootEl.classList.toggle('gdb-collapsed', state.collapsed);
    collapseBtnEl.replaceChildren(createIcon(state.collapsed ? 'plus' : 'minus'));
  }

  function setupDrag(handle) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    handle.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const rect = rootEl.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      rootEl.style.right = 'auto';
      rootEl.style.left = `${origLeft}px`;
      rootEl.style.top = `${origTop}px`;
      e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const nextLeft = Math.min(Math.max(6, origLeft + (e.clientX - startX)), window.innerWidth - 100);
      const nextTop = Math.min(Math.max(6, origTop + (e.clientY - startY)), window.innerHeight - 48);
      rootEl.style.left = `${nextLeft}px`;
      rootEl.style.top = `${nextTop}px`;
    });

    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      const rect = rootEl.getBoundingClientRect();
      localStorage.setItem(STORAGE_KEYS.POS, JSON.stringify({ left: rect.left, top: rect.top }));
    });
  }

  function createPromptRow(item, isPinned) {
    const row = h('div', { className: 'gdb-item' });
    if (item.index === state.activeIndex) row.classList.add('is-active');
    if (isPinned) row.classList.add('is-pinned');

    const displayNum = state.prompts.length - item.index;
    const idxSpan = h('span', {
      className: 'gdb-item-idx',
      textContent: String(displayNum).padStart(2, '0'),
    });

    const textSpan = h('span', {
      className: 'gdb-item-text',
      textContent: item.text,
      title: item.text,
    });

    const pinBtn = h(
      'button',
      {
        className: `gdb-mini-btn${isPinned ? ' pinned-active' : ''}`,
        title: isPinned ? 'Unpin' : 'Pin',
      },
      createIcon(isPinned ? 'pinFilled' : 'pin')
    );
    pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePin(item.key, displayNum);
    });

    const copyBtn = h(
      'button',
      { className: 'gdb-mini-btn', title: 'Copy' },
      createIcon('copy')
    );
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyText(item.text);
    });

    const fillBtn = h(
      'button',
      { className: 'gdb-mini-btn', title: 'Refill input' },
      createIcon('refill')
    );
    fillBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      fillInputBox(item.text);
    });

    const actions = h('div', { className: 'gdb-item-actions' }, pinBtn, copyBtn, fillBtn);
    row.append(idxSpan, textSpan, actions);
    row.addEventListener('click', () => jumpToElement(item.el, item.index));

    return row;
  }

  function renderList() {
    if (!listEl) return;
    countBadgeEl.textContent = String(state.prompts.length);

    const q = state.searchQuery;
    const filtered = q
      ? state.prompts.filter((p) => p.text.toLowerCase().includes(q))
      : state.prompts;

    const nodes = [];

    if (filtered.length === 0) {
      nodes.push(
        h('div', {
          className: 'gdb-empty',
          textContent: state.prompts.length === 0 ? 'No prompts yet' : 'No matches',
        })
      );
      listEl.replaceChildren(...nodes);
      return;
    }

    const pinSet = new Set(getCurrentPins());
    const pinnedItems = filtered.filter((p) => pinSet.has(p.key));
    const regularItems = filtered.filter((p) => !pinSet.has(p.key));

    if (pinnedItems.length > 0) {
      nodes.push(h('div', { className: 'gdb-section-label', textContent: 'PINNED' }));
      pinnedItems.forEach((item) => nodes.push(createPromptRow(item, true)));

      if (regularItems.length > 0) {
        nodes.push(h('div', { className: 'gdb-section-label', textContent: 'ALL' }));
      }
    }

    regularItems.forEach((item) => nodes.push(createPromptRow(item, false)));
    listEl.replaceChildren(...nodes);
  }

  // -------------------- Shortcuts & Observers --------------------
  function bindShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const key = e.key.toLowerCase();

      if (key === 'l') {
        e.preventDefault();
        setScrollLock(!state.scrollLocked);
        return;
      }

      if (key === 'f') {
        e.preventDefault();
        toggleSearch(true);
        return;
      }

      if (key === 'p') {
        e.preventDefault();
        toggleCollapse();
        return;
      }

      if (state.prompts.length === 0) return;

      if (e.key === 'ArrowUp' || key === 'k') {
        e.preventDefault();
        const nextIdx = state.activeIndex <= 0 ? 0 : state.activeIndex - 1;
        jumpToElement(state.prompts[nextIdx].el, nextIdx);
      } else if (e.key === 'ArrowDown' || key === 'j') {
        e.preventDefault();
        const nextIdx =
          state.activeIndex < 0
            ? 0
            : Math.min(state.prompts.length - 1, state.activeIndex + 1);
        jumpToElement(state.prompts[nextIdx].el, nextIdx);
      }
    });
  }

  function startObservers() {
    let scanTimer = null;
    const observer = new MutationObserver(() => {
      if (state.scrollLocked && !state.isInternalJump) {
        enforceAllLockedPositions();
      }

      if (location.pathname !== state.currentPath) {
        const prev = state.currentPath;
        const next = location.pathname;
        state.currentPath = next;
        const isNewChatCreated = prev === '/app' && next.startsWith('/app/');
        if (state.scrollLocked && !isNewChatCreated) {
          setScrollLock(false, true);
        }
        state.activeIndex = -1;
      }

      clearTimeout(scanTimer);
      scanTimer = setTimeout(() => {
        scanPrompts();
        applyTheme();
        if (state.scrollLocked && Date.now() - state.lastShadowScanAt > 2000) {
          state.lastShadowScanAt = Date.now();
          findChatScrollContainers().forEach(ensureScrollListener);
          refreshLockResizeObserver();
        }
      }, 260);
    });

    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('scroll', handleAnyScroll, { passive: true, capture: true });
  }

  // -------------------- Init --------------------
  // Install native scroll interceptors immediately at document_start before Gemini caches them
  patchNativeScrollMethods();

  function init() {
    if (!document.body || !document.head) {
      setTimeout(init, 50);
      return;
    }
    injectStyles();
    attachUserIntentListeners();
    buildPanel();
    bindShortcuts();
    startObservers();
    scanPrompts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
