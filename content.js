(() => {
  'use strict';

  const API = 'https://api.dictionaryapi.dev/api/v2/entries/en/';

  const GAP = 5; // space between the word and the glass
  const EDGE = 12; // minimum distance from the viewport edges
  const CARD_WIDTH = 348;
  const CARD_MAX_HEIGHT = 340;
  const CARD_RADIUS = 28;
  const MAX_MEANINGS = 3;
  const MAX_DEFINITIONS = 3;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // styling

  const CSS = `
    .glass {
      --ink: 18, 20, 28;
      --tint: 255, 255, 255;
      --tint-alpha: .16;
      --rim: .95;
      position: fixed;
      left: 0;
      top: 0;
      box-sizing: border-box;
      overflow: hidden;
      visibility: hidden;
      pointer-events: auto;
      user-select: none;
      -webkit-user-select: none;
      color: rgb(var(--ink));
      font: 400 14px/1.5 -apple-system, BlinkMacSystemFont, "SF Pro Text",
        "Segoe UI Variable Text", "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
      background: rgba(var(--tint), var(--tint-alpha));
      box-shadow:
        0 0 0 .5px rgba(0, 0, 0, .10),
        0 2px 6px rgba(0, 0, 0, .08),
        0 14px 40px rgba(0, 0, 0, .18);
      transition: background-color .35s ease;
    }
    .glass.dark {
      --ink: 255, 255, 255;
      --tint: 24, 26, 34;
      --tint-alpha: .22;
      --rim: .6;
    }
    .glass.open { --tint-alpha: .46; }
    .glass.open.dark { --tint-alpha: .48; }
    .glass.hint { cursor: pointer; }

    /* Bright rim: strongest where light would enter and leave the glass. */
    .rim, .sheen {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
    }
    .rim {
      z-index: 2;
      padding: 1.25px;
      background: linear-gradient(135deg,
        rgba(255, 255, 255, var(--rim)) 0%,
        rgba(255, 255, 255, .28) 28%,
        rgba(255, 255, 255, .08) 50%,
        rgba(255, 255, 255, .28) 72%,
        rgba(255, 255, 255, var(--rim)) 100%);
      mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
    }
    /* Soft inner glow that gives the slab its thickness. */
    .sheen {
      box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, .45),
        inset 0 0 12px rgba(255, 255, 255, .22),
        inset 0 -6px 14px -8px rgba(255, 255, 255, .5),
        inset 0 -10px 18px -10px rgba(40, 60, 110, .16),
        inset 0 0 16px rgba(40, 60, 110, .09);
    }
    .dark .sheen {
      box-shadow:
        inset 0 1px 1px rgba(255, 255, 255, .22),
        inset 0 0 14px rgba(255, 255, 255, .08),
        inset 0 -6px 14px -8px rgba(255, 255, 255, .25);
    }

    .label, .card {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      transition: opacity .2s ease, filter .25s ease, scale .35s ease;
    }
    .label {
      top: 50%;
      transform: translate(-50%, -50%);
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 6px 27px 6px 12px; /* the right side leaves room for Esc */
      white-space: nowrap;
      font-size: 11px;
      font-weight: 600;
      line-height: 16px;
      letter-spacing: .01em;
    }
    .label i { font-style: normal; font-weight: 500; opacity: .55; }
    .open .label { opacity: 0; filter: blur(6px); scale: 1.4; }

    /* Shared by both states: it stays in the corner during the morph. */
    .esc {
      position: absolute;
      z-index: 1;
      top: 4px;
      right: 11px;
      font-size: 7.5px;
      font-weight: 600;
      line-height: 9px;
      color: rgba(var(--ink), .68);
      pointer-events: none;
      transition: top .35s ease, right .35s ease, font-size .35s ease;
    }
    .open .esc { top: 14px; right: 17px; font-size: 10px; line-height: 12px; pointer-events: auto; cursor: pointer; }
    .open .esc:hover { color: rgb(var(--ink)); }

    .card {
      top: 0;
      box-sizing: border-box;
      padding: 20px 22px 16px;
      overflow-y: auto;
      overscroll-behavior: contain;
      scrollbar-width: none;
      opacity: 0;
      filter: blur(8px);
      scale: .94;
      pointer-events: none;
    }
    .open .card {
      opacity: 1;
      filter: none;
      scale: 1;
      pointer-events: auto;
      transition-delay: .09s;
    }

    /* Fade long definitions out instead of cutting a line in half. */
    .card.scrolls {
      padding-bottom: 36px;
      mask-image: linear-gradient(#000 calc(100% - 44px), transparent calc(100% - 6px));
    }

    .word {
      padding-right: 20px; /* long words wrap before reaching Esc */
      font-size: 24px;
      font-weight: 650;
      line-height: 1.2;
      letter-spacing: -.02em;
      overflow-wrap: anywhere;
    }
    .phonetic { margin-top: 3px; font-size: 13px; color: rgba(var(--ink), .68); }
    .pos {
      margin-top: 14px;
      font-size: 12px;
      font-weight: 650;
      color: rgba(var(--ink), .68);
    }
    ol { margin: 4px 0 0; padding: 0 0 0 18px; }
    li { margin-top: 5px; padding-left: 3px; font-weight: 450; }
    li::marker { font-size: 12px; color: rgba(var(--ink), .6); }
    .example { margin-top: 2px; font-size: 13px; font-style: italic; color: rgba(var(--ink), .7); }
    .message { margin-top: 8px; color: rgba(var(--ink), .8); }
    .source {
      display: inline-block;
      margin-top: 14px;
      font-size: 11.5px;
      color: rgba(var(--ink), .66);
      text-decoration: none;
    }
    .source:hover, .source:focus-visible { color: rgb(var(--ink)); text-decoration: underline; }

    .bar {
      height: 10px;
      margin-top: 12px;
      border-radius: 5px;
      background: rgba(var(--ink), .16);
      animation: pulse 1.1s ease-in-out infinite alternate;
    }
    @keyframes pulse { to { opacity: .4; } }

    @media (prefers-reduced-motion: reduce) {
      .glass, .esc, .label, .card { transition: none; }
      .bar { animation: none; }
    }
  `;

  // helpers

  const el = (tag, className, ...children) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  };

  const svg = (tag, attrs = {}, ...children) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    setAttrs(node, attrs);
    node.append(...children);
    return node;
  };

  function setAttrs(node, attrs) {
    for (const name in attrs) node.setAttribute(name, attrs[name]);
  }

  // refraction

  function createLens() {
    const strip = (color, result) => svg('feFlood', { 'flood-color': color, result });
    const merge = (...inputs) =>
      svg('feMerge', {}, ...inputs.map((i) => svg('feMergeNode', { in: i })));

    const left = strip('rgb(255,0,0)', 'left');
    const right = strip('rgb(0,0,0)', 'right');
    const top = strip('rgb(0,255,0)', 'top');
    const bottom = strip('rgb(0,0,0)', 'bottom');
    const softX = svg('feGaussianBlur', { result: 'mapX' });
    const softY = svg('feGaussianBlur', { result: 'mapY' });
    const frost = svg('feGaussianBlur', { in: 'SourceGraphic', result: 'page' });

    // Each colour channel bends by a slightly different amount, which gives the faint colour fringe of real glass.
    const channels = [
      ['r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 1],
      ['g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 0.93],
      ['b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 0.86],
    ].map(([name, matrix, strength]) => ({
      strength,
      bend: svg('feDisplacementMap', {
        in: 'page', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G',
      }),
      pick: svg('feColorMatrix', { type: 'matrix', values: matrix, result: name }),
    }));

    const filter = svg('filter', {
      id: 'lens',
      filterUnits: 'userSpaceOnUse',
      primitiveUnits: 'userSpaceOnUse',
      'color-interpolation-filters': 'sRGB',
    },
      strip('rgb(128,0,0)', 'neutralX'), left, right,
      merge('neutralX', 'left', 'right'), softX,
      strip('rgb(0,128,0)', 'neutralY'), top, bottom,
      merge('neutralY', 'top', 'bottom'), softY,
      svg('feBlend', { in: 'mapX', in2: 'mapY', mode: 'screen', result: 'map' }),
      frost,
      ...channels.flatMap(({ bend, pick }) => [bend, pick]),
      svg('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }),
      svg('feBlend', { in: 'rg', in2: 'b', mode: 'screen' }),
    );

    const root = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true' }, filter);
    root.style.position = 'absolute';

    return {
      root,
      resize(w, h, openness) {
        const bezel = Math.min(h * 0.32, 24);
        const pad = 60;
        const inner = bezel * 0.45;
        const fullW = w + pad * 2;
        const fullH = h + pad * 2;

        setAttrs(filter, { x: -pad, y: -pad, width: fullW, height: fullH });
        setAttrs(left, { x: -pad, y: -pad, width: pad + inner, height: fullH });
        setAttrs(right, { x: w - inner, y: -pad, width: pad + inner, height: fullH });
        setAttrs(top, { x: -pad, y: -pad, width: fullW, height: pad + inner });
        setAttrs(bottom, { x: -pad, y: h - inner, width: fullW, height: pad + inner });

        setAttrs(softX, { stdDeviation: bezel * 0.4 });
        setAttrs(softY, { stdDeviation: bezel * 0.4 });
        // The card needs more frosting than the bubble so its text stays legible.
        setAttrs(frost, { stdDeviation: 1.2 + 3.3 * openness });
        for (const { bend, strength } of channels) {
          setAttrs(bend, { scale: bezel * 3 * strength });
        }
      },
    };
  }

  // UI

  const lens = createLens();
  const label = el('div', 'label', 'Ctrl', el('i', '', '+'), 'Space');
  const card = el('div', 'card');
  card.setAttribute('aria-live', 'polite');
  const esc = el('div', 'esc', 'Esc');
  const glass = el('div', 'glass', el('div', 'sheen'), label, card, esc, el('div', 'rim'));
  glass.style.backdropFilter = 'url(#lens) saturate(1.5)';

  const host = document.createElement('hilex-glass');
  // Inline !important rules keep page styles from affecting the host.
  host.style.cssText = [
    'all: initial', 'display: block', 'position: fixed', 'left: 0', 'top: 0',
    'width: 0', 'height: 0', 'z-index: 2147483647', 'pointer-events: none',
  ].map((rule) => `${rule} !important`).join(';');

  const shadow = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  shadow.adoptedStyleSheets = [sheet];
  shadow.append(lens.root, glass);

  // motion and layout

  // `side` is 0 above the word and 1 below it; `open` is 0 bubble and 1 card.
  const springs = {};
  for (const key of ['w', 'h', 'r', 'side', 'open']) {
    springs[key] = { value: 0, target: 0, velocity: 0 };
  }

  let mode = 'hidden'; // 'hidden' | 'hint' | 'card'
  let active = null; // { word, range }
  let frame = 0;
  let lastTime = 0;

  function aim(targets, instant = false) {
    for (const key in targets) {
      const s = springs[key];
      s.target = targets[key];
      if (instant || reducedMotion.matches) {
        s.value = s.target;
        s.velocity = 0;
      }
    }
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    // Small fixed steps keep the spring stable after a dropped frame.
    let time = Math.min(Math.max(now - lastTime, 0) / 1000, 0.064);
    lastTime = now;
    let moving = false;

    for (; time > 0; time -= 0.004) {
      const dt = Math.min(time, 0.004);
      for (const s of Object.values(springs)) {
        s.velocity += (300 * (s.target - s.value) - 27 * s.velocity) * dt;
        s.value += s.velocity * dt;
      }
    }
    for (const s of Object.values(springs)) {
      if (Math.abs(s.target - s.value) < 0.002 && Math.abs(s.velocity) < 0.02) {
        s.value = s.target;
        s.velocity = 0;
      } else {
        moving = true;
      }
    }

    resizeGlass();
    place();
    frame = moving && mode !== 'hidden' ? requestAnimationFrame(tick) : 0;
  }

  function resizeGlass() {
    const w = Math.max(springs.w.value, 1);
    const h = Math.max(springs.h.value, 1);
    glass.style.width = `${w}px`;
    glass.style.height = `${h}px`;
    glass.style.borderRadius = `${Math.min(springs.r.value, h / 2)}px`;
    lens.resize(w, h, Math.min(Math.max(springs.open.value, 0), 1));
  }

  // Runs on scroll as well as during animation, so the glass follows the word.
  function place() {
    if (!active) return;
    const rect = rectOf(active.range);
    if (!isOnScreen(rect)) {
      dismiss();
      return;
    }
    const w = springs.w.value;
    const h = springs.h.value;
    const above = rect.top - GAP - h;
    const below = rect.bottom + GAP;
    const x = rect.left + rect.width / 2 - w / 2;
    const y = above + (below - above) * springs.side.value;
    const maxX = document.documentElement.clientWidth - w - EDGE;
    glass.style.translate =
      `${clamp(x, EDGE, maxX)}px ${clamp(y, EDGE, innerHeight - h - EDGE)}px`;
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

  const isOnScreen = (rect) => Boolean(rect) && rect.bottom >= 0 && rect.top <= innerHeight;

  function rectOf(range) {
    return [...range.getClientRects()].find((r) => r.width > 0 && r.height > 0);
  }

  // Free height above and below the word.
  function roomAround() {
    const rect = rectOf(active.range);
    if (!rect) return [0, 0];
    return [rect.top, innerHeight - rect.bottom].map((space) => space - GAP - EDGE);
  }

  // Prefer above; stay on the current side if it fits, to avoid needless flips.
  function chooseSide(height, current = 0) {
    const room = roomAround();
    if (room[current] >= height) return current;
    if (room[1 - current] >= height) return 1 - current;
    return room[0] >= room[1] ? 0 : 1;
  }

  // states

  function showHint(selection) {
    if (!host.isConnected) document.documentElement.append(host);
    const wasVisible = mode !== 'hidden';
    active = selection;
    mode = 'hint';

    glass.classList.toggle('dark', hasLightText(selection.range));
    glass.classList.remove('open');
    glass.style.visibility = 'visible';
    glass.classList.add('hint');

    const w = label.offsetWidth;
    const h = label.offsetHeight;
    aim({ w, h, r: h / 2, side: chooseSide(h), open: 0 }, !wasVisible);
    resizeGlass();
    place();

    if (!wasVisible) animateGlass([
      { opacity: 0, scale: 0.6 },
      { opacity: 1, scale: 1 },
    ], 380, 'cubic-bezier(.3, 1.5, .5, 1)');
  }

  async function openCard() {
    const request = active;
    mode = 'card';
    glass.classList.remove('hint');
    glass.classList.add('open');
    renderLoading(request.word);
    fitCard();

    let render;
    try {
      const entry = await lookUp(request.word);
      render = entry
        ? () => renderEntry(entry)
        : () => renderMessage(request.word, 'No definition found for this word.');
    } catch {
      render = () => renderMessage(
        request.word,
        'The dictionary could not be reached. Check your connection and try again.',
      );
    }
    // The user may have closed the card or picked another word meanwhile.
    if (active !== request || mode !== 'card') return;
    render();
    fitCard();
  }

  function fitCard() {
    const w = Math.min(CARD_WIDTH, document.documentElement.clientWidth - EDGE * 2);
    card.style.width = `${w}px`;
    // Shrink rather than cover the word, unless the window is really short.
    const maxHeight = clamp(Math.max(...roomAround()), 140, CARD_MAX_HEIGHT);
    card.style.maxHeight = `${maxHeight}px`;
    card.classList.remove('scrolls');
    card.classList.toggle('scrolls', card.scrollHeight > card.clientHeight);
    card.scrollTop = 0;
    const h = card.offsetHeight;
    aim({ w, h, r: CARD_RADIUS, side: chooseSide(h, springs.side.target), open: 1 });
  }

  function dismiss() {
    if (mode === 'hidden') return;
    mode = 'hidden';
    active = null;
    glass.classList.remove('hint');
    const exit = animateGlass([
      { opacity: 1, scale: 1 },
      { opacity: 0, scale: 0.9 },
    ], 160, 'ease-in');
    exit.onfinish = () => { glass.style.visibility = 'hidden'; };
  }

  let glassAnimation = null;
  function animateGlass(keyframes, duration, easing) {
    glassAnimation?.cancel();
    glassAnimation = glass.animate(keyframes, {
      duration: reducedMotion.matches ? 0 : duration,
      easing,
    });
    return glassAnimation;
  }

  // -------------------------------------------------------------- rendering

  function renderLoading(word) {
    const bars = ['35%', '92%', '74%'].map((width) => {
      const bar = el('div', 'bar');
      bar.style.width = width;
      return bar;
    });
    card.replaceChildren(el('div', 'word', word), ...bars);
  }

  function renderMessage(word, text) {
    card.replaceChildren(el('div', 'word', word), el('div', 'message', text));
  }

  function renderEntry(entry) {
    const nodes = [el('div', 'word', entry.word)];
    if (entry.phonetic) nodes.push(el('div', 'phonetic', entry.phonetic));

    for (const { partOfSpeech, definitions } of entry.meanings.slice(0, MAX_MEANINGS)) {
      const list = el('ol', '', ...definitions.slice(0, MAX_DEFINITIONS).map((d) => {
        const item = el('li', '', d.definition);
        if (d.example) item.append(el('div', 'example', `“${d.example}”`));
        return item;
      }));
      nodes.push(el('div', 'pos', partOfSpeech), list);
    }

    if (entry.source) {
      const link = el('a', 'source', 'From Wiktionary');
      link.href = entry.source;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      nodes.push(link);
    }
    card.replaceChildren(...nodes);
  }

  // dictionary

  const cache = new Map();

  // Resolves to an entry, or null if the dictionary does not have the word.
  async function lookUp(word) {
    if (cache.has(word)) return cache.get(word);

    // Lowercase first (start of a sentence), then as written (proper nouns),
    // then without a possessive ending.
    const lower = word.toLowerCase();
    const candidates = new Set([lower, word, lower.replace(/'s$/, '')]);
    let entry = null;
    for (const candidate of candidates) {
      entry = await fetchEntry(candidate);
      if (entry) break;
    }
    cache.set(word, entry);
    return entry;
  }

  async function fetchEntry(word) {
    const response = await fetch(API + encodeURIComponent(word), {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Dictionary returned ${response.status}`);

    // One word can have several entries (one per etymology): group the
    // definitions by part of speech.
    const entries = await response.json();
    const groups = new Map();
    for (const { partOfSpeech, definitions } of entries.flatMap((e) => e.meanings)) {
      groups.set(partOfSpeech, [...(groups.get(partOfSpeech) ?? []), ...definitions]);
    }
    return {
      word: entries[0].word,
      phonetic: entries[0].phonetic
        || entries.flatMap((e) => e.phonetics ?? []).find((p) => p.text)?.text,
      meanings: [...groups].map(([partOfSpeech, definitions]) => ({ partOfSpeech, definitions })),
      source: entries[0].sourceUrls?.find((url) => url.startsWith('https://')),
    };
  }

  // selection

  function readSelection() {
    const selection = getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) return null;

    const word = selection.toString()
      .replace(/’/g, "'")
      .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
    if (word.length > 45 || !/^\p{L}[\p{L}\p{M}'-]*$/u.test(word)) return null;

    const range = selection.getRangeAt(0).cloneRange();
    return rectOf(range) ? { word, range } : null;
  }

  // Light text means a dark page, which needs dark glass and light ink.
  function hasLightText(range) {
    const node = range.startContainer;
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element) return false;
    const canvas = el('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    context.fillStyle = getComputedStyle(element).color; // any CSS colour format
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return 0.299 * r + 0.587 * g + 0.114 * b > 150;
  }

  const sameRange = (a, b) =>
    a.startContainer === b.startContainer && a.startOffset === b.startOffset
    && a.endContainer === b.endContainer && a.endOffset === b.endOffset;

  let pointerDown = false;
  let closedRange = null; // do not reopen on a selection the user just closed
  let timer = 0;

  function checkSelection() {
    if (pointerDown) return;
    const selection = readSelection();
    if (!selection) {
      closedRange = null;
      dismiss();
      return;
    }
    if (active && sameRange(active.range, selection.range)) return;
    if (closedRange && sameRange(closedRange, selection.range)) return;
    closedRange = null;
    showHint(selection);
  }

  function scheduleCheck() {
    clearTimeout(timer);
    timer = setTimeout(checkSelection, 90);
  }

  function close() {
    closedRange = active?.range ?? null;
    dismiss();
  }

  // events

  document.addEventListener('selectionchange', scheduleCheck);

  addEventListener('pointerdown', (event) => {
    if (event.target === host) return;
    pointerDown = true;
    if (mode !== 'hidden') close();
  }, true);

  for (const type of ['pointerup', 'pointercancel', 'dragend']) {
    addEventListener(type, () => {
      pointerDown = false;
      scheduleCheck();
    }, true);
  }

  addEventListener('keydown', (event) => {
    if (!event.isTrusted) return;
    const plain = !event.altKey && !event.shiftKey && !event.metaKey;
    const isShortcut = event.ctrlKey && plain && event.code === 'Space';
    if (!isShortcut && event.key !== 'Escape') return;

    if (mode === 'hidden') {
      // The word can still be selected after closing: reopen straight away.
      const selection = isShortcut && !event.repeat ? readSelection() : null;
      if (!selection || !isOnScreen(rectOf(selection.range))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      closedRange = null;
      showHint(selection);
      openCard();
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (isShortcut && mode === 'hint') openCard();
    else close();
  }, true);

  // Keep the page's selection when the glass is clicked.
  glass.addEventListener('mousedown', (event) => event.preventDefault());
  esc.addEventListener('click', close);
  glass.addEventListener('click', () => {
    if (mode === 'hint') openCard();
  });

  addEventListener('scroll', () => { if (mode !== 'hidden') place(); }, { capture: true, passive: true });
  addEventListener('resize', () => {
    if (mode === 'card') fitCard();
    else if (mode === 'hint') place();
  });
})();
