import { createSSRApp, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vite-plus/test';

import AbacusIcon from '../src/icons/AbacusIcon';
import { RENDER_CASES, expectSvgContract } from '../../core/test/svg-contract';

const render = (props: Record<string, unknown> = {}): Promise<string> =>
  renderToString(createSSRApp({ render: () => h(AbacusIcon as Component, props) }));

describe('Vue 图标渲染契约', () => {
  for (const testCase of RENDER_CASES) {
    it(testCase.name, async () => {
      expectSvgContract(await render(testCase.props), testCase);
    });
  }

  it('displayName 为 PascalCase + Icon', () => {
    expect((AbacusIcon as unknown as { displayName?: string }).displayName).toBe('AbacusIcon');
  });
});
