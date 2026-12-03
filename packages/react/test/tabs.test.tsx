import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Tabs, type TabItem } from '../src/tabs/index.js';

const items: TabItem[] = [
  { key: 'a', label: '一', children: '内容一' },
  { key: 'b', label: '二', children: '内容二' },
  { key: 'c', label: '三', children: '内容三' },
];

describe('Tabs', () => {
  it('根元素类名与 data-shadow', () => {
    const { container } = render(<Tabs items={items} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-tabs');
    expect(root.hasAttribute('data-shadow')).toBe(true);
  });

  it('shadow=false 时不输出 data-shadow', () => {
    const { container } = render(<Tabs items={items} shadow={false} />);

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-shadow')).toBe(false);
  });

  it('默认激活第一项，只渲染它的面板内容', () => {
    render(<Tabs items={items} />);

    expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('内容一');
  });

  it('roving tabindex：只有激活项在 Tab 序列里', () => {
    render(<Tabs items={items} />);
    const tabs = screen.getAllByRole('tab');

    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
  });

  it('aria-controls 与 panel 的 aria-labelledby 双向关联', () => {
    render(<Tabs items={items} />);
    const first = screen.getAllByRole('tab')[0];
    const panel = screen.getByRole('tabpanel');

    expect(first.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(first.id);
    expect(panel.id).toBeTruthy();
  });

  it('点击切换激活项并触发 onChange', async () => {
    const onChange = vi.fn();
    render(<Tabs items={items} onChange={onChange} />);

    await userEvent.click(screen.getAllByRole('tab')[1]);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('内容二');
  });

  it('受控：值由 prop 决定', async () => {
    function Controlled() {
      const [key, setKey] = useState('a');
      return <Tabs items={items} activeKey={key} onChange={setKey} />;
    }
    render(<Controlled />);

    await userEvent.click(screen.getAllByRole('tab')[2]);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('内容三');
  });

  it('键盘 ArrowRight 循环移动并激活', async () => {
    render(<Tabs items={items} />);
    const tabs = screen.getAllByRole('tab');

    tabs[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(screen.getAllByRole('tab')[1]);
  });

  it('键盘 ArrowLeft 从第一项绕到最后一项', async () => {
    render(<Tabs items={items} />);

    screen.getAllByRole('tab')[0].focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getAllByRole('tab')[2]).toHaveAttribute('aria-selected', 'true');
  });

  it('Home / End 跳到首尾', async () => {
    render(<Tabs items={items} />);

    screen.getAllByRole('tab')[1].focus();
    await userEvent.keyboard('{End}');
    expect(screen.getAllByRole('tab')[2]).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{Home}');
    expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('tablist 带 aria-label', () => {
    render(<Tabs items={items} ariaLabel="示例标签页" />);

    expect(screen.getByRole('tablist')).toHaveAttribute('aria-label', '示例标签页');
  });
});
