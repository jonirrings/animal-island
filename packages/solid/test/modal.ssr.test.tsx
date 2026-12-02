// @vitest-environment node
import { renderToString } from '@solidjs/web';
import { describe, expect, it } from 'vite-plus/test';

import { Modal } from '../src/modal/index.js';

describe('Modal SSR', () => {
  it('服务端没有 document 时不渲染 portal 内容', () => {
    expect(typeof document).toBe('undefined');
    expect(renderToString(() => <Modal open>内容</Modal>)).toBe('');
  });

  it('open=false 在服务端同样不渲染', () => {
    expect(renderToString(() => <Modal open={false}>内容</Modal>)).toBe('');
  });

  it('服务端不会因为 Portal / 定时器 / 焦点 API 崩溃', () => {
    expect(() =>
      renderToString(() => (
        <Modal open title="标题" footer={<button type="button">自定义</button>}>
          内容
        </Modal>
      )),
    ).not.toThrow();
  });
});
