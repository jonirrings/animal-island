import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Button } from '../src/button/index.js';

const text = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

describe('Button', () => {
  it('默认类名按 type → size 顺序输出', () => {
    render(Button, { props: { children: text('确定') } });

    expect(screen.getByRole('button').className).toBe(
      'animal-btn animal-btn--default animal-btn--middle',
    );
  });

  it('修饰符顺序固定：type → size → danger → ghost → block', () => {
    render(Button, {
      props: {
        type: 'primary',
        size: 'small',
        danger: true,
        ghost: true,
        block: true,
        children: text('删除'),
      },
    });

    expect(screen.getByRole('button').className).toBe(
      'animal-btn animal-btn--primary animal-btn--small animal-btn--danger animal-btn--ghost animal-btn--block',
    );
  });

  it('使用方 className 排在内置类名之后', () => {
    render(Button, { props: { className: 'my-btn', children: text('x') } });

    const button = screen.getByRole('button');
    expect(button.className.endsWith('my-btn')).toBe(true);
    expect(button.className.startsWith('animal-btn')).toBe(true);
  });

  it('根元素带 data-part="root"', () => {
    render(Button, { props: { children: text('x') } });

    expect(screen.getByRole('button').getAttribute('data-part')).toBe('root');
  });

  it('loading 用 data-loading 表达，不产生 --loading 类名', () => {
    render(Button, { props: { loading: true, children: text('加载') } });

    const button = screen.getByRole('button');
    expect(button.hasAttribute('data-loading')).toBe(true);
    expect(button.getAttribute('data-loading')).toBe('');
    expect(button.className).not.toContain('animal-btn--loading');
    expect(button.querySelector('.animal-btn__loading-icon')).not.toBeNull();
  });

  it('disabled 同时输出原生属性与 data-disabled', () => {
    render(Button, { props: { disabled: true, children: text('x') } });

    const button = screen.getByRole('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.hasAttribute('data-disabled')).toBe(true);
  });

  it('children 包在 animal-btn__label 里', () => {
    render(Button, { props: { children: text('文字') } });

    expect(screen.getByText('文字').closest('.animal-btn__label')).not.toBeNull();
  });

  it('children 也接受纯文本', () => {
    render(Button, { props: { children: '纯文本' } });

    expect(screen.getByText('纯文本').closest('.animal-btn__label')).not.toBeNull();
  });

  it('htmlType 映射到原生 type', () => {
    render(Button, { props: { htmlType: 'submit', children: text('提交') } });

    expect(screen.getByRole('button').getAttribute('type')).toBe('submit');
  });

  it('点击事件透传给使用方', async () => {
    const onClick = vi.fn();
    render(Button, { props: { onclick: onClick, children: text('x') } });

    await fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
