import { describe, expect, it, vi } from 'vite-plus/test';

import { Button } from '../src/button/index.js';
import { click, mount } from './helpers.js';

describe('Button', () => {
  it('默认类名按 type → size 顺序输出', () => {
    const { container } = mount(() => <Button>确定</Button>);
    const button = container.querySelector('button')!;
    expect(button.className).toBe('animal-btn animal-btn--default animal-btn--middle');
  });

  it('修饰符顺序固定：type → size → danger → ghost → block', () => {
    const { container } = mount(() => (
      <Button type="primary" size="small" danger ghost block>
        删除
      </Button>
    ));
    expect(container.querySelector('button')!.className).toBe(
      'animal-btn animal-btn--primary animal-btn--small animal-btn--danger animal-btn--ghost animal-btn--block',
    );
  });

  it('使用方 class 排在内置类名之后', () => {
    const { container } = mount(() => <Button class="my-btn">x</Button>);
    const button = container.querySelector('button')!;
    expect(button.className).toBe('animal-btn animal-btn--default animal-btn--middle my-btn');
    expect(button.classList.contains('animal-btn')).toBe(true);
  });

  it('根元素带 data-part="root"', () => {
    const { container } = mount(() => <Button>x</Button>);
    expect(container.querySelector('button')!.getAttribute('data-part')).toBe('root');
  });

  it('loading 用 data-loading 表达，不产生 --loading 类名', () => {
    const { container } = mount(() => <Button loading>加载</Button>);
    const button = container.querySelector('button')!;
    expect(button.getAttribute('data-loading')).toBe('');
    expect(button.className).not.toContain('animal-btn--loading');
    expect(container.querySelector('[data-part="loadingIcon"]')).not.toBeNull();
    expect(container.querySelector('.animal-btn__loading-icon')).not.toBeNull();
  });

  it('loading 优先于 icon', () => {
    const { container } = mount(() => (
      <Button loading icon={<span data-testid="icon">★</span>}>
        x
      </Button>
    ));
    expect(container.querySelector('[data-part="icon"]')).toBeNull();
    expect(container.querySelector('[data-part="loadingIcon"]')).not.toBeNull();
  });

  it('icon 包在 animal-btn__icon 里', () => {
    const { container } = mount(() => <Button icon={<span data-icon>★</span>}>x</Button>);
    const icon = container.querySelector('[data-part="icon"]')!;
    expect(icon.className).toBe('animal-btn__icon');
    expect(icon.querySelector('[data-icon]')).not.toBeNull();
  });

  it('disabled 同时输出原生属性与 data-disabled', () => {
    const { container } = mount(() => <Button disabled>x</Button>);
    const button = container.querySelector('button')!;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('data-disabled')).toBe('');
  });

  it('children 包在 animal-btn__label 里', () => {
    const { container } = mount(() => <Button>文字</Button>);
    const label = container.querySelector('.animal-btn__label')!;
    expect(label.textContent).toBe('文字');
    expect(label.getAttribute('data-part')).toBe('label');
  });

  it('htmlType 映射到原生 type', () => {
    const { container } = mount(() => <Button htmlType="submit">提交</Button>);
    expect(container.querySelector('button')!.getAttribute('type')).toBe('submit');
  });

  it('点击事件透传给使用方', () => {
    const onClick = vi.fn();
    const { container } = mount(() => <Button onClick={onClick}>x</Button>);
    click(container.querySelector('button')!);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('使用方传入的 data-* 不会覆盖内部 data-part / data-loading', () => {
    const { container } = mount(() => (
      <Button data-part="hacked" data-loading="hacked" loading>
        x
      </Button>
    ));
    const button = container.querySelector('button')!;
    expect(button.getAttribute('data-part')).toBe('root');
    expect(button.getAttribute('data-loading')).toBe('');
  });
});
