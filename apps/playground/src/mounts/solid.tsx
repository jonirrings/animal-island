import { render } from '@solidjs/web';
import * as Lib from '@animal-island/solid';
import type { Mount, MountRequest } from './types.js';

export const mount: Mount = (el: HTMLElement, request: MountRequest) => {
  const Comp = (Lib as Record<string, unknown>)[request.name] as never;
  // render 返回拆卸函数；Solid 的 props 是响应式的，但这里只喂静态值。
  return render(() => <Comp {...request.props}>{request.text}</Comp>, el);
};
