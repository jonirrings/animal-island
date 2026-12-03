import { createSignal } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Switch } from '../src/switch/index.js';
import { click, mount } from './helpers.js';

function rootOf(container: HTMLElement): HTMLButtonElement {
  return container.querySelector<HTMLButtonElement>('[data-part="root"]')!;
}

describe('Switch', () => {
  it('根元素类名顺序：块 → 尺寸 → 使用方 class', () => {
    const plain = mount(() => <Switch />);
    expect(rootOf(plain.container).className).toBe('animal-switch animal-switch--default');

    const custom = mount(() => <Switch size="small" class="my-switch" />);
    expect(rootOf(custom.container).className).toBe(
      'animal-switch animal-switch--small my-switch',
    );
  });

  it('每个 part 的类名、data-part 与语义属性', () => {
    const { container } = mount(() => <Switch />);
    const root = rootOf(container);
    const handle = container.querySelector('[data-part="handle"]')!;
    const inner = container.querySelector('[data-part="inner"]')!;

    expect(root.tagName).toBe('BUTTON');
    expect(root.type).toBe('button');
    expect(root.getAttribute('role')).toBe('switch');
    expect(root.getAttribute('aria-checked')).toBe('false');
    expect(handle.className).toBe('animal-switch__handle');
    expect(inner.className).toBe('animal-switch__inner');
    expect(container.querySelector('[data-part="spinner"]')).toBeNull();
  });

  it('点击切换 aria-checked / data-checked 并触发 onChange', () => {
    const onChange = vi.fn();
    const { container } = mount(() => <Switch onChange={onChange} />);
    const root = rootOf(container);

    click(root);

    expect(root.getAttribute('aria-checked')).toBe('true');
    expect(root.hasAttribute('data-checked')).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(true);

    click(root);

    expect(root.getAttribute('aria-checked')).toBe('false');
    expect(root.hasAttribute('data-checked')).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('defaultChecked 与 checkedChildren / unCheckedChildren', () => {
    const { container } = mount(() => (
      <Switch defaultChecked checkedChildren="开" unCheckedChildren="关" />
    ));
    const root = rootOf(container);
    const inner = container.querySelector('[data-part="inner"]')!;

    expect(root.getAttribute('aria-checked')).toBe('true');
    expect(inner.textContent).toBe('开');

    click(root);
    expect(inner.textContent).toBe('关');
  });

  it('受控：点击不写内部状态，显示跟随 checked', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Switch checked={false} onChange={onChange} />
    ));
    const root = rootOf(container);

    click(root);

    expect(onChange).toHaveBeenCalledWith(true);
    expect(root.getAttribute('aria-checked')).toBe('false');
    expect(root.hasAttribute('data-checked')).toBe(false);
  });

  it('受控：使用方写回 checked 后状态更新', () => {
    const [checked, setChecked] = createSignal(false);
    const { container } = mount(() => (
      <Switch checked={checked()} onChange={(next) => setChecked(next)} />
    ));
    const root = rootOf(container);

    click(root);

    expect(checked()).toBe(true);
    expect(root.getAttribute('aria-checked')).toBe('true');
  });

  it('loading：data-loading / aria-busy / spinner，且点击不切换', () => {
    const onChange = vi.fn();
    const { container } = mount(() => <Switch loading onChange={onChange} />);
    const root = rootOf(container);

    expect(root.hasAttribute('data-loading')).toBe(true);
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(root.disabled).toBe(false);
    expect(container.querySelector('[data-part="spinner"]')!.className).toBe(
      'animal-switch__spinner',
    );

    click(root);

    expect(onChange).not.toHaveBeenCalled();
    expect(root.getAttribute('aria-checked')).toBe('false');
  });

  it('disabled：data-disabled 且点击不切换', () => {
    const onChange = vi.fn();
    const { container } = mount(() => <Switch disabled onChange={onChange} />);
    const root = rootOf(container);

    expect(root.disabled).toBe(true);
    expect(root.hasAttribute('data-disabled')).toBe(true);

    click(root);

    expect(onChange).not.toHaveBeenCalled();
    expect(root.getAttribute('aria-checked')).toBe('false');
  });

  it('ariaLabel / ariaLabelledby 映射到 aria-*', () => {
    const { container } = mount(() => (
      <Switch ariaLabel="开关" ariaLabelledby="switch-label" />
    ));
    const root = rootOf(container);

    expect(root.getAttribute('aria-label')).toBe('开关');
    expect(root.getAttribute('aria-labelledby')).toBe('switch-label');
  });
});
