import { createApp, h } from 'vue';
import * as Lib from '@animal-island/vue';
import type { Mount, MountRequest } from './types.js';

export const mount: Mount = (el: HTMLElement, request: MountRequest) => {
  const Comp = (Lib as Record<string, unknown>)[request.name] as never;
  // children 走默认插槽：Vue 的组件不读 `children` prop。
  const slots =
    request.text === undefined ? undefined : { default: () => request.text };
  const app = createApp({ render: () => h(Comp, request.props, slots) });
  app.mount(el);
  return () => app.unmount();
};
