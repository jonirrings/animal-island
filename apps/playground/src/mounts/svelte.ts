import { mount as mountSvelte, unmount as unmountSvelte } from 'svelte';
import Preview from './Preview.svelte';
import type { Mount, MountRequest } from './types.js';

export const mount: Mount = (el: HTMLElement, request: MountRequest) => {
  const instance = mountSvelte(Preview, {
    target: el,
    props: { ...request },
  });
  return () => unmountSvelte(instance);
};
