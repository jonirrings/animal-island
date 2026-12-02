import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Button } from '../src/button/index.js';

describe('Button', () => {
  it('默认类名按 type → size 顺序输出', () => {
    render(<Button>确定</Button>);
    expect(screen.getByRole('button')).toHaveClass(
      'animal-btn animal-btn--default animal-btn--middle',
    );
  });

  it('修饰符顺序固定：type → size → danger → ghost → block', () => {
    render(
      <Button type="primary" size="small" danger ghost block>
        删除
      </Button>,
    );
    expect(screen.getByRole('button')).toHaveClass(
      'animal-btn animal-btn--primary animal-btn--small animal-btn--danger animal-btn--ghost animal-btn--block',
    );
  });

  it('使用方 className 排在内置类名之后', () => {
    render(<Button className="my-btn">x</Button>);
    const button = screen.getByRole('button');
    expect(button.className.endsWith('my-btn')).toBe(true);
    expect(button).toHaveClass('animal-btn');
  });

  it('根元素带 data-part="root"', () => {
    render(<Button>x</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('data-part', 'root');
  });

  it('loading 用 data-loading 表达，不产生 --loading 类名', () => {
    render(<Button loading>加载</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('data-loading');
    expect(button.className).not.toContain('animal-btn--loading');
  });

  it('disabled 同时输出原生属性与 data-disabled', () => {
    render(<Button disabled>x</Button>);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('data-disabled');
  });

  it('children 包在 animal-btn__label 里', () => {
    render(<Button>文字</Button>);
    expect(screen.getByText('文字')).toHaveClass('animal-btn__label');
  });

  it('htmlType 映射到原生 type', () => {
    render(<Button htmlType="submit">提交</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
  });

  it('点击事件透传给使用方', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>x</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
