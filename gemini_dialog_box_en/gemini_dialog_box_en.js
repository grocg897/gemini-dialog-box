// ==UserScript==
// @name         Gemini Dialog Box
// @namespace    https://github.com/grocg897/gemini-dialog-box
// @version      1.2.3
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
    lockedAnchorEl: null,
    lockedAnchorOffset: 0,
    lockedAnchorText: '',
    lockedContainer: null,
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
    return !!(node && node.nodeType === 1 && node.closest && node.closest('#gdb-root'));
  }

  function isInsideSidebar(node) {
    return !!(
      node &&
      node.nodeType === 1 &&
      node.closest &&
      node.closest('bard-sidenav, side-navigation-v2, [role="navigation"], nav')
    );
  }

  function isScrollableElement(el) {
    if (!el || el.nodeType !== 1 || isInsidePanel(el) || isInsideSidebar(el)) return false;
    if (el.scrollTop > 0) return true;
    const style = window.getComputedStyle(el);
    const oy = style.overflowY;
    if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') return false;
    return el.scrollHeight > el.clientHeight + 4;
  }

  function collectAncestors(startEl, outSet) {
    let cur = startEl;
    while (cur) {
      if (cur.nodeType === 1 && isScrollableElement(cur)) {
        outSet.add(cur);
      }
      if (cur.parentElement) {
        cur = cur.parentElement;
      } else {
        const root = cur.getRootNode ? cur.getRootNode() : null;
        cur = root && root.host ? root.host : null;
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
        scanScrollableTree(el.shadowRoot, outSet);
      }
    }
  }

  function findChatScrollContainers() {
    const result = new Set();
    const anchors = document.querySelectorAll(
      'user-query, model-response, [data-message-author-role], infinite-scroller, chat-window'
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

  function getPrimaryScrollContainer() {
    const all = findChatScrollContainers().filter((el) => el !== document.scrollingElement);
    if (all.length > 0) {
      all.sort((a, b) => b.scrollHeight - a.scrollHeight);
      return all[0];
    }
    return document.scrollingElement || document.documentElement;
  }

  function getAnchorFingerprint(el) {
    if (!el) return '';
    return (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 72);
  }

  function getAnchorCandidates() {
    const blocks = document.querySelectorAll(
      'user-query, model-response p, model-response li, model-response pre, model-response h1, model-response h2, model-response h3, model-response, [data-message-author-role]'
    );
    return Array.from(blocks).filter((el) => !isInsidePanel(el) && !isInsideSidebar(el));
  }

  function captureVisibleAnchor(primaryContainer) {
    state.lockedAnchorEl = null;
    state.lockedAnchorOffset = 0;
    state.lockedAnchorText = '';
    state.lockedContainer = primaryContainer || null;
    if (!primaryContainer) return;

    const cRect = primaryContainer.getBoundingClientRect();
    const topEdge = Math.max(cRect.top, 0);
    const bottomEdge = Math.min(cRect.bottom, window.innerHeight);

    const candidates = getAnchorCandidates();
    let best = null;
    let bestScore = Infinity;

    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      if (r.height < 8) continue;
      if (r.bottom <= topEdge + 10 || r.top >= bottomEdge - 10) continue;
      const fp = getAnchorFingerprint(el);
      if (fp.length < 4) continue;
      // Prefer an element whose top is closest to the top edge of the viewport
      const score = Math.abs(r.top - topEdge);
      if (score < bestScore) {
        bestScore = score;
        best = { el, offset: r.top - cRect.top, fp };
      }
    }

    if (best) {
      state.lockedAnchorEl = best.el;
      state.lockedAnchorOffset = best.offset;
      state.lockedAnchorText = best.fp;
    }
  }

  function reacquireAnchorByText() {
    if (!state.lockedAnchorText) return null;
    const candidates = getAnchorCandidates();
    for (const el of candidates) {
      if (getAnchorFingerprint(el) === state.lockedAnchorText) {
        state.lockedAnchorEl = el;
        return el;
      }
    }
    return null;
  }

  function captureAllScrollPositions() {
    state.lockedPositions.clear();
    const containers = findChatScrollContainers();
    for (const el of containers) {
      state.lockedPositions.set(el, el.scrollTop);
    }
    state.lockedWindowY = window.scrollY;
    captureVisibleAnchor(getPrimaryScrollContainer());
  }

  function instantSetScrollTop(el, top) {
    if (!el) return;
    if (Math.abs(el.scrollTop - top) <= 1) return;
    state.isRestoring = true;
    try {
      try {
        nativeScrollTo.call(el, { top, behavior: 'instant' });
      } catch {
        // fallback
      }
      if (nativeScrollTopDesc && nativeScrollTopDesc.set) {
        nativeScrollTopDesc.set.call(el, top);
      } else {
        el.scrollTop = top;
      }
    } finally {
      state.isRestoring = false;
    }
  }

  function enforceAllLockedPositions() {
    if (!state.scrollLocked || state.isInternalJump || state.isRestoring) return;

    const now = Date.now();
    const userScrolling = now - state.lastUserScrollAt <= 160;
    const primary =
      (state.lockedContainer && state.lockedContainer.isConnected ? state.lockedContainer : null) ||
      getPrimaryScrollContainer();

    if (userScrolling) {
      for (const el of state.lockedPositions.keys()) {
        if (!el.isConnected) {
          state.lockedPositions.delete(el);
          continue;
        }
        state.lockedPositions.set(el, el.scrollTop);
      }
      if (primary) state.lockedPositions.set(primary, primary.scrollTop);
      state.lockedWindowY = window.scrollY;
      captureVisibleAnchor(primary);
      return;
    }

    // 1. Anchor-first restoration (immune to virtual-scroll unmounting / height changes above viewport)
    let anchor = state.lockedAnchorEl;
    if (!anchor || !anchor.isConnected) {
      anchor = reacquireAnchorByText();
    }

    let anchorRestoredPrimary = false;
    if (anchor && anchor.isConnected && primary && primary !== document.scrollingElement) {
      const cRect = primary.getBoundingClientRect();
      const aRect = anchor.getBoundingClientRect();
      const drift = aRect.top - cRect.top - state.lockedAnchorOffset;
      if (Math.abs(drift) > 1.5) {
        const maxTop = Math.max(0, primary.scrollHeight - primary.clientHeight);
        const targetTop = Math.min(maxTop, Math.max(0, primary.scrollTop + drift));
        instantSetScrollTop(primary, targetTop);
      }
      state.lockedPositions.set(primary, primary.scrollTop);
      anchorRestoredPrimary = true;
    }

    // 2. Secondary raw scrollTop guard for other containers (or primary if no anchor exists yet)
    for (const [el, savedTop] of state.lockedPositions.entries()) {
      if (!el.isConnected) {
        state.lockedPositions.delete(el);
        continue;
      }
      if (el === primary && (anchorRestoredPrimary || state.lockedAnchorText)) {
        // If anchor was temporarily unmounted by virtual scroller, do NOT slam scrollTop to a huge stale value
        continue;
      }
      if (Math.abs(el.scrollTop - savedTop) > 1) {
        instantSetScrollTop(el, savedTop);
      }
    }

    if (Math.abs(window.scrollY - state.lockedWindowY) > 1) {
      state.isRestoring = true;
      try {
        nativeWindowScrollTo({ top: state.lockedWindowY, behavior: 'instant' });
      } catch {
        nativeWindowScrollTo(window.scrollX, state.lockedWindowY);
      } finally {
        state.isRestoring = false;
      }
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

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.scrollLocked) {
        state.lastUserScrollAt = 0;
        enforceAllLockedPositions();
        setTimeout(enforceAllLockedPositions, 80);
      }
    });

    window.addEventListener('focus', () => {
      if (state.scrollLocked) {
        state.lastUserScrollAt = 0;
        enforceAllLockedPositions();
      }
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
      Date.now() - state.lastUserScrollAt > 160;

    const shouldBlockWindow = () =>
      state.scrollLocked &&
      !state.isInternalJump &&
      !state.isRestoring &&
      Date.now() - state.lastUserScrollAt > 160;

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
    if (!target || target.nodeType !== 1 || isInsidePanel(target) || isInsideSidebar(target)) return;

    const now = Date.now();
    if (now - state.lastUserScrollAt <= 160) {
      state.lockedPositions.set(target, target.scrollTop);
      state.lockedWindowY = window.scrollY;
      if (target !== document.scrollingElement) {
        captureVisibleAnchor(target);
      }
      return;
    }

    enforceAllLockedPositions();
  }

  function setScrollLock(enabled, silent = false) {
    state.scrollLocked = enabled;
    document.documentElement.classList.toggle('gdb-scroll-locked', enabled);

    if (enabled) {
      captureAllScrollPositions();
      state.lastUserScrollAt = 0;
      startContinuousLockLoop();
    } else {
      stopContinuousLockLoop();
      state.lockedPositions.clear();
      state.lockedAnchorEl = null;
      state.lockedAnchorText = '';
      state.lockedContainer = null;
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
        { className: 'gdb-title-wrap', title: 'Gemini Dialog Box v1.2.3 (Alt+L Lock · Alt+↑↓ Jump · Alt+F Search · Alt+P Collapse)' },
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
