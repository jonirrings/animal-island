/**
 * 站点交互：语言 / 主题 / 搜索 / 分类 / 尺寸 / 描边颜色 / 预览底色
 * / 详情弹窗 / 运行时切换 / 下载与复制。
 *
 * 图标格子由 Astro 在构建时生成（内联 SVG），这里只做客户端筛选、重绘与弹窗，
 * 保证 936 枚图标首屏无需框架运行时即可浏览。
 */

import { messages, format } from '../i18n/messages.js';

const STORE_THEME = 'ai-theme';
const STORE_LANG = 'ai-lang';
const INK = '#2A2A2A';
const CREAM = '#FAEDCD';

const state = {
  lang: 'zh',
  q: '',
  cat: 'all',
  size: 55,
  color: INK,
  bg: 'auto',
  colorAuto: true,
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const t = (key, params) => format(messages[state.lang][key] ?? key, params);

/**
 * 只把主结构的墨色描边换成给定颜色。
 * 图标里的彩色描边与扁平填充都是设计的一部分，原样保留。
 */
const recolor = (svg, color) => svg.replace(/stroke="#2A2A2A"/g, `stroke="${color}"`);

/** 未着色的原始 SVG，颜色重绘时从这里取，避免反复替换后丢色。 */
const originalSvg = new Map();

let shown = 0;
let currentCell = null;
let currentTab = 'react';

/* ------------------------------------------------------------ 语言 */
const applyLang = (lang, { persist = true } = {}) => {
  state.lang = lang;
  document.documentElement.lang = lang;
  if (persist) {
    try {
      localStorage.setItem(STORE_LANG, lang);
    } catch {}
  }

  for (const el of $$('[data-i18n]')) {
    if (el.dataset.stateFilled) continue;
    const key = el.dataset.i18n;
    const text = messages[lang][key];
    if (text) el.textContent = text;
  }

  for (const chip of $$('[data-cat-id]')) {
    const label = chip.querySelector('[data-cat-label]');
    if (!label) continue;
    label.textContent = lang === 'zh' ? chip.dataset.catZh || chip.dataset.catTitle : chip.dataset.catTitle;
  }

  const langLabel = $('[data-lang-label]');
  if (langLabel) langLabel.textContent = messages[lang]['lang.switch'];

  const search = $('#iconSearch');
  if (search) search.placeholder = messages[lang]['explorer.search'];

  const colorInput = $('#colorInput');
  if (colorInput) colorInput.setAttribute('aria-label', messages[lang]['explorer.color.custom']);

  updateStatus();
  refreshModalText();
};

/* ------------------------------------------------------------ 主题 */
const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORE_THEME, theme);
  } catch {}
};

/* ------------------------------------------------------------ 筛选 */
const visibleCells = () => $$('.cell');

const matches = (cell) => {
  if (state.cat !== 'all' && cell.dataset.cat !== state.cat) return false;
  if (!state.q) return true;
  const q = state.q.toLowerCase();
  return (
    cell.dataset.id.toLowerCase().includes(q) ||
    (cell.dataset.zh || '').includes(state.q) ||
    (cell.dataset.comp || '').toLowerCase().includes(q)
  );
};

const updateStatus = () => {
  const el = $('#exploreStatus');
  if (!el) return;
  const total = Number(el.dataset.total || shown);
  el.textContent = t('explorer.status', { shown, total });
};

const filterGrid = () => {
  let count = 0;
  for (const cell of visibleCells()) {
    const ok = matches(cell);
    cell.hidden = !ok;
    if (ok) count += 1;
  }
  shown = count;
  const empty = $('#exploreEmpty');
  if (empty) empty.hidden = count !== 0;
  updateStatus();
};

/* ------------------------------------------------------------ 尺寸 */
const applySize = (size) => {
  state.size = size;
  const grid = $('#iconGrid');
  if (grid) grid.style.setProperty('--icon-size', `${size}px`);
  const out = $('#sizeOut');
  if (out) out.textContent = String(size);
  const preview = $('#modalPreview');
  if (preview) preview.style.setProperty('--preview-size', `${Math.max(96, size * 3)}px`);
};

/* --------------------------------------------------- 描边颜色与预览底色 */
/** 描边默认色由「预览底 + 站点主题」共同决定：深色底/深色主题用奶油色，否则墨色。 */
const autoColorFor = () => {
  if (state.bg === 'dark') return CREAM;
  return document.documentElement.dataset.theme === 'dark' ? CREAM : INK;
};

const redrawColors = () => {
  for (const cell of visibleCells()) {
    const source = originalSvg.get(cell);
    const host = cell.querySelector('.cell__icon');
    if (source && host) host.innerHTML = recolor(source, state.color);
  }
  refreshModalPreview();
};

const applyColor = (hex) => {
  state.color = hex;
  const input = $('#colorInput');
  if (input && /^#[0-9A-Fa-f]{6}$/.test(hex)) input.value = hex;
  for (const btn of $$('.swatch-btn')) {
    btn.setAttribute(
      'aria-pressed',
      String((btn.dataset.hex || '').toUpperCase() === hex.toUpperCase()),
    );
  }
  redrawColors();
};

/** 用户显式选色后不再自动推导。 */
const pickColor = (hex) => {
  state.colorAuto = false;
  applyColor(hex);
};

const refreshAutoColor = () => {
  if (state.colorAuto) applyColor(autoColorFor());
};

const initColorSwatches = () => {
  const host = $('#colorSwatches');
  if (!host) return;

  const quick = [
    { hex: INK, label: '墨黑' },
    { hex: '#264653', label: '深蓝' },
    { hex: '#8B5E3C', label: '棕' },
    { hex: '#FFFFFF', label: '白' },
    { hex: CREAM, label: '奶油' },
  ];

  host.innerHTML =
    quick
      .map(
        (c) =>
          `<button class="swatch-btn" type="button" data-hex="${c.hex}" style="--sw:${c.hex}" aria-pressed="${c.hex === state.color}" aria-label="描边颜色 ${c.label}" title="${c.label}"></button>`,
      )
      .join('') +
    `<input type="color" id="colorInput" value="${state.color}" aria-label="${t('explorer.color.custom')}" title="${t('explorer.color.custom')}">`;

  for (const btn of $$('.swatch-btn', host)) {
    btn.addEventListener('click', () => pickColor(btn.dataset.hex));
  }
  $('#colorInput')?.addEventListener('input', (event) => pickColor(event.currentTarget.value));
};

const applyBg = (bg) => {
  state.bg = bg;
  const grid = $('#iconGrid');
  if (grid) {
    if (bg === 'auto') delete grid.dataset.bg;
    else grid.dataset.bg = bg;
  }
  for (const btn of $$('#bgToggle [data-bg]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.bg === bg));
  }
  refreshAutoColor();
};

/* ------------------------------------------------------------ 代码片段 */
const PKG = {
  react: '@animal-island/react-icons',
  vue: '@animal-island/vue-icons',
  svelte: '@animal-island/svelte-icons',
  solid: '@animal-island/solid-icons',
};

const snippet = (fw, comp, id) => {
  const pkg = PKG[fw];
  switch (fw) {
    case 'react':
      return `import { ${comp} } from '${pkg}';\n\n<${comp} size={48} />`;
    case 'vue':
      return `<script setup>\nimport { ${comp} } from '${pkg}';\n<\/script>\n\n<template>\n  <${comp} :size="48" />\n</template>`;
    case 'svelte':
      return `<script>\n  import { ${comp} } from '${pkg}';\n<\/script>\n\n<${comp} size={48} />`;
    case 'solid':
      return `import { ${comp} } from '${pkg}';\n\n<${comp} size={48} />`;
    case 'deep':
      return `// 只需一枚图标时，走子路径导入\nimport ${comp} from '${pkg}/icons/${comp}';`;
    default:
      return '';
  }
};

/* ------------------------------------------------------------ 弹窗 */
const refreshModalText = () => {
  if (!currentCell) return;
  const code = $('#modalCode');
  if (code) code.textContent = snippet(currentTab, currentCell.dataset.comp, currentCell.dataset.id);
  const copyBtn = $('#modalCopy');
  if (copyBtn) copyBtn.textContent = t('modal.copy');
};

const refreshModalPreview = () => {
  if (!currentCell) return;
  const preview = $('#modalPreview');
  const source = originalSvg.get(currentCell);
  if (preview && source) preview.innerHTML = recolor(source, state.color);
};

const openModal = (cell) => {
  currentCell = cell;
  const modal = $('#iconModal');
  if (!modal) return;

  refreshModalPreview();
  applySize(state.size);

  const title = $('#modalTitle');
  if (title) title.textContent = cell.dataset.id;
  const sub = $('#modalSub');
  if (sub) sub.textContent = `${cell.dataset.zh || cell.dataset.id} · ${cell.dataset.catLabel || cell.dataset.cat}`;

  refreshModalText();
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
};

const closeModal = () => {
  const modal = $('#iconModal');
  if (modal) modal.hidden = true;
  document.body.style.overflow = '';
  currentCell = null;
};

/* ------------------------------------------------------------ 复制与下载 */
const toast = (msg) => {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('toast--show');
  setTimeout(() => el.classList.remove('toast--show'), 1600);
};

const copyText = async (text, label) => {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${label} ✓`);
  } catch {
    toast('复制失败');
  }
};

const downloadCurrent = () => {
  if (!currentCell) return;
  const source = originalSvg.get(currentCell);
  if (!source) return;
  const svg = recolor(source, state.color);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentCell.dataset.id}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t('modal.downloaded'));
};

/* ------------------------------------------------------------ 运行时切换 */
const selectRuntime = (fw) => {
  for (const btn of $$('[data-runtime-btn]')) {
    const active = btn.dataset.runtimeBtn === fw;
    btn.setAttribute('aria-selected', String(active));
    if (active) btn.classList.add('is-active');
    else btn.classList.remove('is-active');
  }
  for (const panel of $$('[data-runtime-panel]')) {
    panel.hidden = panel.dataset.runtimePanel !== fw;
  }
};

/* ------------------------------------------------------------ 吸顶工具栏 */
const initExplorerBar = () => {
  const bar = $('.explorer__bar');
  if (!bar) return;
  const headerH =
    parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h'), 10) || 66;
  const update = () => {
    bar.classList.toggle('is-stuck', bar.getBoundingClientRect().top <= headerH + 1);
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
};

/* ------------------------------------------------------------ 重置 */
const resetFilters = () => {
  state.q = '';
  state.cat = 'all';
  state.colorAuto = true;
  state.bg = 'auto';

  const search = $('#iconSearch');
  if (search) search.value = '';
  const sizeInput = $('#sizeInput');
  if (sizeInput) sizeInput.value = '55';

  for (const chip of $$('[data-cat-id]')) {
    chip.classList.toggle('is-active', chip.dataset.catId === 'all');
  }

  applySize(55);
  applyBg('auto');
  applyColor(autoColorFor());
  filterGrid();
};

/* ------------------------------------------------------------ 使用方式 tab */
const selectUsage = (tab) => {
  for (const btn of $$('[data-usage-tab]')) {
    btn.setAttribute('aria-selected', String(btn.dataset.usageTab === tab));
  }
  for (const panel of $$('[data-usage-panel]')) {
    panel.hidden = panel.dataset.usagePanel !== tab;
  }
};

/* ------------------------------------------------------------ 初始化 */
export const initSite = () => {
  try {
    const saved = localStorage.getItem(STORE_LANG);
    if (saved === 'en' || saved === 'zh') state.lang = saved;
  } catch {}
  applyLang(state.lang, { persist: false });

  // 缓存原始 SVG，颜色重绘以它为准
  for (const cell of visibleCells()) {
    const host = cell.querySelector('.cell__icon');
    if (host) originalSvg.set(cell, host.innerHTML);
  }

  $('#langToggle')?.addEventListener('click', () => {
    document.documentElement.dataset.switching = '1';
    applyLang(state.lang === 'zh' ? 'en' : 'zh');
    setTimeout(() => delete document.documentElement.dataset.switching, 120);
  });

  $('#themeToggle')?.addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    refreshAutoColor();
  });

  const search = $('#iconSearch');
  search?.addEventListener('input', () => {
    state.q = search.value.trim();
    filterGrid();
  });
  $('#searchClear')?.addEventListener('click', () => {
    if (search) search.value = '';
    state.q = '';
    filterGrid();
  });

  for (const chip of $$('[data-cat-id]')) {
    chip.addEventListener('click', () => {
      state.cat = chip.dataset.catId;
      for (const other of $$('[data-cat-id]')) other.classList.toggle('is-active', other === chip);
      filterGrid();
    });
  }

  const sizeInput = $('#sizeInput');
  sizeInput?.addEventListener('input', () => applySize(Number(sizeInput.value)));
  applySize(state.size);

  initColorSwatches();
  for (const btn of $$('#bgToggle [data-bg]')) {
    btn.addEventListener('click', () => applyBg(btn.dataset.bg));
  }
  // applyBg 会通过 refreshAutoColor 完成首次着色，不必再单独调用 applyColor
  applyBg('auto');

  for (const cell of visibleCells()) {
    cell.addEventListener('click', () => openModal(cell));
    cell.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openModal(cell);
      }
    });
  }
  $('#modalClose')?.addEventListener('click', closeModal);
  $('#modalBackdrop')?.addEventListener('click', closeModal);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeModal();
      return;
    }
    // 按 "/" 快速聚焦搜索
    if (event.key !== '/') return;
    const tag = document.activeElement?.tagName ?? '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    const modal = $('#iconModal');
    if (modal && !modal.hidden) return;
    event.preventDefault();
    search?.focus();
  });

  for (const btn of $$('[data-code-tab]')) {
    btn.addEventListener('click', () => {
      currentTab = btn.dataset.codeTab;
      for (const other of $$('[data-code-tab]')) {
        other.setAttribute('aria-selected', String(other === btn));
      }
      refreshModalText();
    });
  }

  $('#modalCopy')?.addEventListener('click', () => {
    if (currentCell) copyText($('#modalCode').textContent, t('modal.copied'));
  });
  $('#modalCopyName')?.addEventListener('click', () => {
    if (currentCell) copyText(currentCell.dataset.comp, t('modal.copiedName'));
  });
  $('#modalDownload')?.addEventListener('click', downloadCurrent);
  $('#resetBtn')?.addEventListener('click', resetFilters);

  for (const btn of $$('[data-usage-tab]')) {
    btn.addEventListener('click', () => selectUsage(btn.dataset.usageTab));
  }
  selectUsage('install');

  // 使用方式里的复制按钮：data-copy-target 指向代码块，data-copy 直接给文本
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-copy-target]');
    if (target) {
      const source = document.getElementById(target.dataset.copyTarget);
      if (source) copyText(source.textContent, t('modal.copied'));
      return;
    }
    const direct = event.target.closest('[data-copy]');
    if (direct) copyText(direct.dataset.copy, t('modal.copied'));
  });

  for (const btn of $$('[data-runtime-btn]')) {
    btn.addEventListener('click', () => selectRuntime(btn.dataset.runtimeBtn));
  }
  selectRuntime('react');

  initExplorerBar();
  filterGrid();
};
