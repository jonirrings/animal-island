import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Tabs, type TabItem } from '../src/tabs/index.js';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

const items: TabItem[] = [
  { key: 'a', label: text('一'), children: text('内容一') },
  { key: 'b', label: text('二'), children: text('内容二') },
  { key: 'c', label: text('三'), children: text('内容三') },
];

describe('Tabs', () => {
  it('根元素类名与 data-shadow', () => {
    const { container } = render(Tabs, { props: { items } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-tabs');
    expect(root.hasAttribute('data-shadow')).toBe(true);
  });

  it('默认激活第一项，只渲染它的面板内容', () => {
    render(Tabs, { props: { items } });

    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toBe('内容一');
  });

  it('点击切换并触发 onChange', async () => {
    const onChange = vi.fn();
    render(Tabs, { props: { items, onChange } });

    await fireEvent.click(screen.getAllByRole('tab')[1]);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('tabpanel').textContent).toBe('内容二');
  });

  it('roving tabindex 与 aria 关联', () => {
    render(Tabs, { props: { items } });
    const tabs = screen.getAllByRole('tab');
    const panel = screen.getByRole('tabpanel');

    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(tabs[0].getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);
  });

  it('键盘 End 跳到最后一个并激活', async () => {
    render(Tabs, { props: { items } });

    await fireEvent.keyDown(screen.getByRole('tablist'), { key: 'End' });
    expect(screen.getAllByRole('tab')[2].getAttribute('aria-selected')).toBe('true');
  });
});
