import { renderToString } from '@solidjs/web';
import { describe, it } from 'vite-plus/test';

import AbacusIcon from '../src/icons/AbacusIcon';
import { RENDER_CASES, expectSvgContract } from '../../core/test/svg-contract';

const render = (props: Record<string, unknown> = {}): string =>
  renderToString(() => AbacusIcon(props as never));

describe('Solid 图标渲染契约', () => {
  for (const testCase of RENDER_CASES) {
    it(testCase.name, () => {
      expectSvgContract(render(testCase.props), testCase);
    });
  }
});
