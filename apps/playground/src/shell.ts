/**
 * playground 的外壳：侧栏、控件面板、预览容器。
 *
 * 用原生 DOM 写，不引入第五个框架 —— 壳里没有一行组件代码，四个框架的差异
 * 全部收在 `mounts/` 里。这样「换框架」只换挂载层，面板行为完全一致，
 * 对比四个框架时不会有「这个框架的面板长得不一样」的干扰。
 */

import { BY_SLUG, CATEGORIES, COMPONENTS, type ComponentEntry, type Control } from './catalog.js';
import { specOf } from './specs.js';
import type { Mount, MountRequest } from './mounts/types.js';

export type Framework = 'react' | 'vue' | 'solid' | 'svelte';

export const FRAMEWORKS: { id: Framework; label: string }[] = [
  { id: 'react', label: 'React' },
  { id: 'vue', label: 'Vue' },
  { id: 'solid', label: 'Solid' },
  { id: 'svelte', label: 'Svelte' },
];

export interface ShellState {
  framework: Framework;
  slug: string;
  /** 面板上被改过的值；没改过的键不会出现在这里 */
  values: Record<string, unknown>;
  /** children 文本；undefined 表示沿用 spec 里的 */
  text?: string;
}

export interface ShellDeps {
  /** 按框架取挂载函数（动态 import，避免四个运行时同时进包） */
  loadMount(framework: Framework): Promise<Mount>;
  /** 状态变化时回调，供 URL 同步 */
  onChange(state: ShellState): void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Record<string, string>> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined) node.setAttribute(key, value);
  }
  for (const child of children) {
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

/** 面板值 + 规格数据合成最终 props。 */
export function resolveProps(entry: ComponentEntry, state: ShellState): Record<string, unknown> {
  const spec = specOf(entry.slug);
  const props: Record<string, unknown> = { ...spec.props };

  for (const control of entry.controls) {
    const overridden = Object.hasOwn(state.values, control.name);
    if (!overridden) continue;
    const value = state.values[control.name];
    // 空字符串会让组件拿到 '' 而不是自己的默认值，等于把「没填」变成「填了空」。
    if (typeof value === 'string' && value === '') {
      delete props[control.name];
      continue;
    }
    props[control.name] = value;
  }

  return props;
}

export function resolveText(entry: ComponentEntry, state: ShellState): string | undefined {
  if (state.text !== undefined) return state.text;
  return specOf(entry.slug).text;
}

export function createShell(root: HTMLElement, deps: ShellDeps, initial?: Partial<ShellState>) {
  const first = COMPONENTS[0].slug;
  let state: ShellState = {
    framework: initial?.framework ?? 'react',
    slug: initial?.slug && BY_SLUG.has(initial.slug) ? initial.slug : first,
    values: {},
  };
  let dispose: (() => void) | null = null;
  /** 每次重挂递增，用来丢弃过期的异步加载结果 */
  let mountToken = 0;

  const stage = el('div', { class: 'stage__canvas' });
  const panel = el('div', { class: 'panel__body' });
  const previewNote = el('p', { class: 'stage__note' });
  const meta = el('div', { class: 'stage__meta' });
  const nav = el('nav', { class: 'sidebar__nav' });
  const tabs = el('div', { class: 'framework-tabs', role: 'tablist' });

  async function remount() {
    const entry = BY_SLUG.get(state.slug);
    if (!entry) return;

    const token = ++mountToken;
    dispose?.();
    dispose = null;
    stage.replaceChildren();

    const spec = specOf(entry.slug);
    previewNote.textContent = spec.note ?? '';
    previewNote.hidden = !spec.note;
    if (spec.overlay) {
      previewNote.hidden = false;
      previewNote.textContent =
        '浮层组件：预览会盖住面板。改任一值或切换组件即可关闭。' +
        (spec.note ? ` ${spec.note}` : '');
    }

    const request: MountRequest = {
      name: entry.name,
      props: resolveProps(entry, state),
      text: resolveText(entry, state),
    };

    const mount = await deps.loadMount(state.framework);
    // 加载期间用户可能又切了框架或组件。
    if (token !== mountToken) return;
    dispose = mount(stage, request);
  }

  function renderNav() {
    nav.replaceChildren();
    for (const category of CATEGORIES) {
      nav.append(el('h3', { class: 'sidebar__group' }, category.label));
      for (const entry of category.entries) {
        const link = el('a', {
          class: 'sidebar__link',
          href: `?fw=${state.framework}&c=${entry.slug}`,
          'aria-current': entry.slug === state.slug ? 'page' : 'false',
        });
        link.textContent = entry.title;
        link.addEventListener('click', (event) => {
          event.preventDefault();
          select(entry.slug);
        });
        nav.append(link);
      }
    }
  }

  function renderFrameworkTabs() {
    tabs.replaceChildren();
    for (const item of FRAMEWORKS) {
      const button = el('button', {
        class: 'framework-tabs__item',
        type: 'button',
        role: 'tab',
        'aria-selected': String(item.id === state.framework),
      });
      button.textContent = item.label;
      button.addEventListener('click', () => {
        if (state.framework === item.id) return;
        state = { ...state, framework: item.id };
        renderFrameworkTabs();
        renderNav();
        deps.onChange(state);
        void remount();
      });
      tabs.append(button);
    }
  }

  function renderPanel() {
    const entry = BY_SLUG.get(state.slug);
    if (!entry) return;
    panel.replaceChildren();

    const spec = specOf(entry.slug);
    if (spec.text !== undefined) {
      const row = el('label', { class: 'panel__row' });
      row.append(el('span', { class: 'panel__name' }, 'children'));
      const input = el('input', { class: 'panel__input', type: 'text' }) as HTMLInputElement;
      input.value = resolveText(entry, state) ?? '';
      input.placeholder = '（空）';
      input.addEventListener('input', () => {
        state = { ...state, text: input.value };
        schedule();
      });
      row.append(input);
      panel.append(row);
    }

    if (entry.controls.length === 0) {
      panel.append(el('p', { class: 'panel__empty' }, '这个组件没有可调的简单 props。'));
    }

    for (const control of entry.controls) {
      panel.append(controlRow(control));
    }

    if (entry.skipped.length > 0) {
      panel.append(
        el(
          'details',
          { class: 'panel__skipped' },
          el('summary', {}, `面板不支持的 props（${entry.skipped.length}）`),
          el('p', {}, entry.skipped.join('、')),
        ),
      );
    }
  }

  function controlRow(control: Control): HTMLElement {
    const row = el('label', { class: 'panel__row' });
    row.append(el('span', { class: 'panel__name' }, control.name));

    if (control.kind === 'boolean') {
      const input = el('input', { type: 'checkbox' }) as HTMLInputElement;
      input.checked = control.value;
      input.addEventListener('change', () => {
        update(control.name, input.checked);
      });
      row.append(input);
      return row;
    }

    if (control.kind === 'enum') {
      const select = el('select', { class: 'panel__input' }) as HTMLSelectElement;
      for (const option of control.options) {
        const item = el('option', { value: option });
        item.textContent = option;
        select.append(item);
      }
      select.value = control.value;
      select.addEventListener('change', () => update(control.name, select.value));
      row.append(select);
      return row;
    }

    const input = el('input', {
      class: 'panel__input',
      type: control.kind === 'number' ? 'number' : 'text',
    }) as HTMLInputElement;
    input.value = control.value === undefined ? '' : String(control.value);
    if (control.value === undefined) input.placeholder = '未设置（用组件默认）';
    input.addEventListener('input', () => {
      if (control.kind === 'number') {
        // 清空输入等于「恢复默认」：把键从覆盖表里删掉，而不是传 0。
        if (input.value === '') {
          clear(control.name);
          return;
        }
        const parsed = Number(input.value);
        if (!Number.isFinite(parsed)) return;
        update(control.name, parsed);
      } else {
        update(control.name, input.value);
      }
    });
    row.append(input);
    return row;
  }

  function clear(name: string) {
    const values = { ...state.values };
    delete values[name];
    state = { ...state, values };
    schedule();
  }

  function update(name: string, value: unknown) {
    state = { ...state, values: { ...state.values, [name]: value } };
    schedule();
  }

  /** 输入框连续打字时不必每个字符都重挂，合并到下一帧。 */
  let pending: number | null = null;
  function schedule() {
    if (pending !== null) cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      pending = null;
      deps.onChange(state);
      void remount();
    });
  }

  function select(slug: string) {
    if (state.slug === slug) return;
    // 换组件就丢掉上一个组件的控件值，否则会带着不相干的 props 过去。
    state = { ...state, slug, values: {}, text: undefined };
    renderNav();
    renderMeta();
    renderPanel();
    deps.onChange(state);
    void remount();
  }

  function renderMeta() {
    const entry = BY_SLUG.get(state.slug);
    if (!entry) return;
    meta.replaceChildren(
      el('h2', { class: 'stage__title' }, entry.title),
      el('p', { class: 'stage__desc' }, entry.desc),
    );
  }

  root.replaceChildren(
    el(
      'header',
      { class: 'topbar' },
      el('h1', { class: 'topbar__title' }, 'Animal Island · Playground'),
      tabs,
      el(
        'a',
        { class: 'topbar__link', href: '/' },
        '文档站',
      ),
    ),
    el(
      'div',
      { class: 'layout' },
      el('aside', { class: 'sidebar' }, el('h2', { class: 'sidebar__title' }, '组件'), nav),
      el(
        'main',
        { class: 'stage' },
        meta,
        el('div', { class: 'stage__preview' }, stage),
        previewNote,
        el('div', { class: 'panel' }, el('h2', { class: 'panel__title' }, 'Props'), panel),
      ),
    ),
  );

  renderFrameworkTabs();
  renderMeta();
  renderNav();
  renderPanel();
  void remount();

  return {
    state: () => state,
  };
}
