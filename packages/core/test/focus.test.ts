import { beforeEach, describe, expect, it } from 'vite-plus/test';

import { focusInto, getFocusableElements, trapTabKey } from '../src/focus.js';

function mount(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElement;
}

function pressTab(options: { shiftKey?: boolean } = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: 'Tab',
    shiftKey: options.shiftKey ?? false,
    cancelable: true,
    bubbles: true,
  });
  return event;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('getFocusableElements', () => {
  it('按 DOM 顺序返回可聚焦元素', () => {
    const root = mount(`
      <div>
        <button id="a">a</button>
        <input id="b" />
        <a id="c" href="#">c</a>
      </div>
    `);
    expect(getFocusableElements(root).map((el) => el.id)).toEqual(['a', 'b', 'c']);
  });

  it('排除 disabled 与 tabindex="-1"', () => {
    const root = mount(`
      <div>
        <button id="a">a</button>
        <button id="b" disabled>b</button>
        <div id="c" tabindex="-1">c</div>
        <div id="d" tabindex="0">d</div>
      </div>
    `);
    expect(getFocusableElements(root).map((el) => el.id)).toEqual(['a', 'd']);
  });

  it('排除 aria-hidden="true" 的元素', () => {
    const root = mount(`
      <div>
        <button id="a">a</button>
        <button id="b" aria-hidden="true">b</button>
      </div>
    `);
    expect(getFocusableElements(root).map((el) => el.id)).toEqual(['a']);
  });
});

describe('trapTabKey', () => {
  it('非 Tab 键不接管', () => {
    const root = mount('<div><button id="a">a</button></div>');
    const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    expect(trapTabKey(event, { getRoot: () => root })).toBe(false);
  });

  it('焦点在最后一个元素时，Tab 回到第一个', () => {
    const root = mount(`
      <div>
        <button id="a">a</button>
        <button id="b">b</button>
      </div>
    `);
    const last = root.querySelector('#b') as HTMLElement;
    last.focus();

    const event = pressTab();
    expect(trapTabKey(event, { getRoot: () => root })).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('a');
  });

  it('焦点在第一个元素时，Shift+Tab 回到最后一个', () => {
    const root = mount(`
      <div>
        <button id="a">a</button>
        <button id="b">b</button>
      </div>
    `);
    const first = root.querySelector('#a') as HTMLElement;
    first.focus();

    const event = pressTab({ shiftKey: true });
    expect(trapTabKey(event, { getRoot: () => root })).toBe(true);
    expect(document.activeElement?.id).toBe('b');
  });

  it('中间元素不接管，交给浏览器默认行为', () => {
    const root = mount(`
      <div>
        <button id="a">a</button>
        <button id="b">b</button>
        <button id="c">c</button>
      </div>
    `);
    (root.querySelector('#b') as HTMLElement).focus();

    const event = pressTab();
    expect(trapTabKey(event, { getRoot: () => root })).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  it('没有可聚焦元素时把焦点放到 root', () => {
    const root = mount('<div tabindex="-1" id="root"></div>');
    const event = pressTab();
    expect(trapTabKey(event, { getRoot: () => root })).toBe(true);
    expect(document.activeElement?.id).toBe('root');
  });
});

describe('focusInto', () => {
  it('聚焦第一个可聚焦元素', () => {
    const root = mount('<div><button id="a">a</button><button id="b">b</button></div>');
    focusInto(root);
    expect(document.activeElement?.id).toBe('a');
  });

  it('没有可聚焦元素时聚焦 root 自身', () => {
    const root = mount('<div tabindex="-1" id="root"></div>');
    focusInto(root);
    expect(document.activeElement?.id).toBe('root');
  });

  it('root 为空时安全返回', () => {
    expect(() => focusInto(null)).not.toThrow();
  });
});
