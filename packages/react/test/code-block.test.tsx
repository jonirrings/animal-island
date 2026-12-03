import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { CodeBlock } from '../src/code-block/index.js';

describe('CodeBlock', () => {
  it('默认渲染 root / pre / copy 三个 part', () => {
    const { container } = render(<CodeBlock code="<Button>Hi</Button>" />);

    expect(container.querySelector('[data-part="root"]')!.className).toBe('animal-code-block');
    expect(container.querySelector('[data-part="pre"]')!.className).toBe('animal-code-block__pre');
    expect(container.querySelector('[data-part="copy"]')!.className).toBe(
      'animal-code-block__copy',
    );
  });

  it('未复制时 data-copy-state 为 idle，按钮文案来自内置文案', () => {
    const { container } = render(<CodeBlock code="const a = 1;" />);
    const root = container.querySelector('[data-part="root"]')!;
    const copy = container.querySelector('[data-part="copy"]')!;

    expect(root.getAttribute('data-copy-state')).toBe('idle');
    expect(copy.textContent).toBe('复制');
    expect(copy.getAttribute('aria-label')).toBe('复制代码');
  });

  it('copyable=false 不渲染复制按钮，但 root 仍带 data-copy-state', () => {
    const { container } = render(<CodeBlock code="const a = 1;" copyable={false} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(container.querySelector('[data-part="copy"]')).toBeNull();
    expect(root.getAttribute('data-copy-state')).toBe('idle');
    expect(root.hasAttribute('data-copyable')).toBe(false);
  });

  it('copyable 默认在 root 上带 data-copyable', () => {
    const { container } = render(<CodeBlock code="const a = 1;" />);
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-copyable')).toBe(true);
  });

  it('JSX 源码按 jsx 着色，切出带 data-token 的片段', () => {
    const { container } = render(<CodeBlock code={'<Button type="primary">Hi</Button>'} />);
    const root = container.querySelector('[data-part="root"]')!;
    const tokens = container.querySelectorAll('[data-part="token"]');

    expect(root.getAttribute('data-language')).toBe('jsx');
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens[0].className).toBe('animal-code-block__token');
  });

  it('shell 源码按 shell 着色', () => {
    const { container } = render(<CodeBlock code="pnpm install" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('data-language')).toBe('shell');
  });

  it('还原后的文本与传入的 code 完全一致', () => {
    const code = 'const a = 1;\n<Card color="app-teal">x</Card>';
    const { container } = render(<CodeBlock code={code} />);

    expect(container.querySelector('[data-part="pre"]')!.textContent).toBe(code);
  });

  it('shell 分支的注释 token 带斜体标记', () => {
    // 只有 shell 规则的注释是斜体（与存量两版一致），JSX 分支的注释保持正体。
    const { container } = render(<CodeBlock code="pnpm install // 说明" />);
    const italic = container.querySelectorAll('[data-token-italic]');

    expect(italic.length).toBe(1);
    expect(italic[0].textContent).toBe('// 说明');
  });

  it('复制成功后 data-copy-state 变 copied 并回调 onCopy', async () => {
    // jsdom 没有 Clipboard API，这里补一个只记录调用的实现。
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const onCopy = vi.fn();
    const { container } = render(<CodeBlock code="const a = 1;" onCopy={onCopy} />);
    const copy = container.querySelector('[data-part="copy"]') as HTMLButtonElement;
    const root = container.querySelector('[data-part="root"]')!;

    copy.click();
    await vi.waitFor(() => expect(root.getAttribute('data-copy-state')).toBe('copied'));

    expect(copy.textContent).toBe('已复制');
    expect(copy.getAttribute('aria-label')).toBe('代码已复制');
    expect(onCopy).toHaveBeenCalledWith('const a = 1;');
    expect(writeText).toHaveBeenCalledWith('const a = 1;');
  });

  it('复制失败时进入 error 态', async () => {
    const original = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });

    const { container } = render(<CodeBlock code="const a = 1;" />);
    const copy = container.querySelector('[data-part="copy"]') as HTMLButtonElement;
    const root = container.querySelector('[data-part="root"]')!;

    copy.click();
    await vi.waitFor(() => expect(root.getAttribute('data-copy-state')).toBe('error'));

    expect(copy.textContent).toBe('复制失败');

    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: original });
  });

  it('messages 可覆盖按钮文案', () => {
    const { container } = render(
      <CodeBlock code="x" messages={{ copy: 'Copy', copyAria: 'Copy code' }} />,
    );
    const copy = container.querySelector('[data-part="copy"]')!;

    expect(copy.textContent).toBe('Copy');
    expect(copy.getAttribute('aria-label')).toBe('Copy code');
  });

  it('使用方 className 追加在内置类名之后', () => {
    const { container } = render(<CodeBlock code="x" className="mine" />);
    expect(container.querySelector('[data-part="root"]')!.className).toBe('animal-code-block mine');
  });
});
