import { render } from 'svelte/server';
import { describe, it } from 'vite-plus/test';

import AbacusIcon from '../src/icons/AbacusIcon.svelte';
import { RENDER_CASES, expectSvgContract } from '../../core/test/svg-contract';

const renderSvg = (props: Record<string, unknown> = {}): string =>
  render(AbacusIcon, { props: props as never }).body;

describe('Svelte 图标渲染契约', () => {
  for (const testCase of RENDER_CASES) {
    it(testCase.name, () => {
      expectSvgContract(renderSvg(testCase.props), testCase);
    });
  }
});
