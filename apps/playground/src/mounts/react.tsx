import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import * as Lib from '@animal-island/react';
import type { Mount, MountRequest } from './types.js';

export const mount: Mount = (el: HTMLElement, request: MountRequest) => {
  const Comp = (Lib as Record<string, unknown>)[request.name] as never;
  const root = createRoot(el);
  root.render(createElement(Comp, request.props, request.text));
  return () => root.unmount();
};
