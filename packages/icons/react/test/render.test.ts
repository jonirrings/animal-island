import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vite-plus/test';

import AbacusIcon from '../src/icons/AbacusIcon';
import { RENDER_CASES, expectSvgContract } from '../../core/test/svg-contract';

const render = (props: Record<string, unknown> = {}): string =>
  renderToStaticMarkup(createElement(AbacusIcon, props));

describe('React 图标渲染契约', () => {
  for (const testCase of RENDER_CASES) {
    it(testCase.name, () => {
      expectSvgContract(render(testCase.props), testCase);
    });
  }

  it('displayName 为 PascalCase + Icon', () => {
    expect((AbacusIcon as unknown as { displayName?: string }).displayName).toBe('AbacusIcon');
  });
});
