import { createSignal, flush } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Tabs, type TabItem } from '../src/tabs/index.js';
import { mount } from './helpers.js';

const items: TabItem[] = [
  { key: 'a', label: '一', children: '内容一' },
  { key: 'b', label: '二', children: '内容二' },
  { key: 'c', label: '三', children: '内容三' },
];

describe('Tabs', () => {
  it('根元素类名与 data-shadow', () => {
    const { container } = mount(() => <Tabs items={items} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-tabs');
    expect(root.hasAttribute('data-shadow')).toBe(true);
  });

  it('默认激活第一项，只渲染它的面板内容', () => {
    const { container } = mount(() => <Tabs items={items} />);

    expect(container.querySelectorAll('[role="tab"]')[0].getAttribute('aria-selected')).toBe('true');
    expect(container.querySelector('[role="tabpanel"]')!.textContent).toBe('内容一');
  });

  it('点击切换并触发 onChange', () => {
    const onChange = vi.fn();
    const { container } = mount(() => <Tabs items={items} onChange={onChange} />);

    (container.querySelectorAll('[role="tab"]')[1] as HTMLButtonElement).click();
    flush();

    expect(onChange).toHaveBeenCalledWith('b');
    expect(container.querySelector('[role="tabpanel"]')!.textContent).toBe('内容二');
  });

  it('受控：值由 prop 决定', () => {
    const [key, setKey] = createSignal('a');
    const { container } = mount(() => (
      <Tabs items={items} activeKey={key()} onChange={(next) => setKey(next)} />
    ));

    (container.querySelectorAll('[role="tab"]')[2] as HTMLButtonElement).click();
    flush();

    expect(container.querySelector('[role="tabpanel"]')!.textContent).toBe('内容三');
  });

  it('roving tabindex 与 aria 关联', () => {
    const { container } = mount(() => <Tabs items={items} />);
    const tabs = Array.from(container.querySelectorAll('[role="tab"]'));
    const panel = container.querySelector('[role="tabpanel"]')!;

    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(tabs[0].getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);
  });
});
