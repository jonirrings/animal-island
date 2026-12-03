import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';

import { CodeBlock } from '../src/code-block/index.js';

describe('CodeBlock', () => {
  it('默认渲染 root / pre / copy 三个 part', () => {
    const wrapper = mount(CodeBlock, { props: { code: '<Button>Hi</Button>' } });

    expect(wrapper.classes()).toEqual(['animal-code-block']);
    expect(wrapper.find('[data-part="pre"]').classes()).toEqual(['animal-code-block__pre']);
    expect(wrapper.find('[data-part="copy"]').classes()).toEqual(['animal-code-block__copy']);
  });

  it('未复制时 data-copy-state 为 idle，按钮文案来自内置文案', () => {
    const wrapper = mount(CodeBlock, { props: { code: 'const a = 1;' } });
    const copy = wrapper.find('[data-part="copy"]');

    expect(wrapper.attributes('data-copy-state')).toBe('idle');
    expect(copy.text()).toBe('复制');
    expect(copy.attributes('aria-label')).toBe('复制代码');
  });

  it('copyable=false 不渲染复制按钮，但 root 仍带 data-copy-state', () => {
    const wrapper = mount(CodeBlock, { props: { code: 'x', copyable: false } });

    expect(wrapper.find('[data-part="copy"]').exists()).toBe(false);
    expect(wrapper.attributes('data-copy-state')).toBe('idle');
    expect(wrapper.attributes('data-copyable')).toBeUndefined();
  });

  it('copyable 默认在 root 上带 data-copyable', () => {
    const wrapper = mount(CodeBlock, { props: { code: 'x' } });
    expect(wrapper.attributes('data-copyable')).toBeDefined();
  });

  it('JSX 源码按 jsx 着色，切出带 data-token 的片段', () => {
    const wrapper = mount(CodeBlock, { props: { code: '<Button type="primary">Hi</Button>' } });
    const tokens = wrapper.findAll('[data-part="token"]');

    expect(wrapper.attributes('data-language')).toBe('jsx');
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens[0].classes()).toEqual(['animal-code-block__token']);
  });

  it('shell 源码按 shell 着色', () => {
    const wrapper = mount(CodeBlock, { props: { code: 'pnpm install' } });
    expect(wrapper.attributes('data-language')).toBe('shell');
  });

  it('还原后的文本与传入的 code 完全一致', () => {
    const code = 'const a = 1;\n<Card color="app-teal">x</Card>';
    const wrapper = mount(CodeBlock, { props: { code } });

    expect(wrapper.find('[data-part="pre"]').text()).toBe(code);
  });

  it('shell 分支的注释 token 带斜体标记', () => {
    const wrapper = mount(CodeBlock, { props: { code: 'pnpm install // 说明' } });
    const italic = wrapper.findAll('[data-token-italic]');

    expect(italic.length).toBe(1);
    expect(italic[0].text()).toBe('// 说明');
  });

  it('复制成功后 data-copy-state 变 copied 并派发 copy 事件', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    const wrapper = mount(CodeBlock, { props: { code: 'const a = 1;' } });
    await wrapper.find('[data-part="copy"]').trigger('click');
    await vi.waitFor(() => expect(wrapper.attributes('data-copy-state')).toBe('copied'));

    expect(wrapper.find('[data-part="copy"]').text()).toBe('已复制');
    expect(wrapper.emitted('copy')).toEqual([['const a = 1;']]);
    expect(writeText).toHaveBeenCalledWith('const a = 1;');
  });

  it('复制失败时进入 error 态', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });

    const wrapper = mount(CodeBlock, { props: { code: 'x' } });
    await wrapper.find('[data-part="copy"]').trigger('click');
    await vi.waitFor(() => expect(wrapper.attributes('data-copy-state')).toBe('error'));

    expect(wrapper.find('[data-part="copy"]').text()).toBe('复制失败');
  });

  it('messages 可覆盖按钮文案', () => {
    const wrapper = mount(CodeBlock, {
      props: { code: 'x', messages: { copy: 'Copy', copyAria: 'Copy code' } },
    });
    const copy = wrapper.find('[data-part="copy"]');

    expect(copy.text()).toBe('Copy');
    expect(copy.attributes('aria-label')).toBe('Copy code');
  });

  it('使用方 class 追加在内置类名之后', () => {
    const wrapper = mount(CodeBlock, { props: { code: 'x' }, attrs: { class: 'mine' } });
    expect(wrapper.classes()).toEqual(['animal-code-block', 'mine']);
  });
});
