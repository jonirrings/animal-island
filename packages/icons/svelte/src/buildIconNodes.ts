import { scaleStrokeAttributes } from '@animal-island/icon-core';
import type { IconNode } from './types';

/**
 * 把节点树建到给定的 SVG 容器里。
 *
 * 必须走 `createElementNS`：`document.createElement('path')` 得到的是 XHTML
 * 命名空间的元素，放进 `<svg>` 里既没有 `getBBox` 也不绘制。Svelte 的
 * `<svelte:element>` 与 `{@html}`（内部用 `<template>` 解析）都会踩到这一点。
 *
 * 用在 `<g>` 上而不是 `<svg>` 上：`<g>` 是静态标签，Svelte 编译期就按 SVG
 * 命名空间创建，action 只负责往里塞子树，不会误删 Svelte 管理的 `<title>`。
 */
export function iconNodes(
  target: SVGGElement,
  params: { nodes: IconNode[]; factor: number },
) {
  let current = params;

  const render = () => {
    while (target.firstChild) target.removeChild(target.firstChild);
    appendNodes(target, current.nodes, current.factor);
  };

  render();

  return {
    update(next: { nodes: IconNode[]; factor: number }) {
      current = next;
      render();
    },
  };
}

function appendNodes(parent: Node, nodes: IconNode[], factor: number) {
  for (const [tag, attributes, children] of nodes) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(scaleStrokeAttributes(attributes, factor))) {
      element.setAttribute(key, String(value));
    }
    if (children?.length) appendNodes(element, children, factor);
    parent.appendChild(element);
  }
}
