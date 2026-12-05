<script lang="ts">
  // 动态 Icon：节点树由数据决定，无法在编译期写成静态标签，这里用 action 走
  // createElementNS（见 buildIconNodes.ts）。注意子节点只在客户端出现，
  // 服务端渲染的 HTML 里 <g> 是空的 —— 需要 SSR 时请用具体图标组件
  // （StarIcon 等），它们是静态标记，服务端和客户端都完整。
  import { iconNodes } from './buildIconNodes';
  import { resolveIconSvg } from './iconProps';
  import type { IconData, IconProps } from './types';

  let { icon, children, ...rest }: IconProps & { icon: IconData } = $props();

  const resolved = $derived(resolveIconSvg(rest as IconProps, icon, children != null));
</script>

<svg {...resolved.svg}>
  {#if resolved.title != null}<title>{resolved.title}</title>{/if}
  <g use:iconNodes={{ nodes: icon.node, factor: resolved.factor }}></g>
  {@render children?.()}
</svg>
