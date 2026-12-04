<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { TooltipProps } from './types.js';

  let {
    title,
    placement = 'top',
    trigger = 'hover',
    variant = 'default',
    bordered = true,
    className,
    class: klass,
    children,
    ...rest
  }: TooltipProps = $props();

  const ISLAND_CLIP_PATH =
    'M0.501,0.005 L0.501,0.005 L0.523,0.005 L0.549,0.006 C0.704,0.01,0.796,0.017,0.825,0.027 L0.827,0.028 C0.872,0.045,0.939,0.044,0.978,0.17 C1,0.254,1,0.365,0.99,0.505 L0.988,0.513 C0.979,0.558,0.971,0.598,0.965,0.633 C0.956,0.689,0.979,0.77,0.964,0.865 C0.953,0.928,0.921,0.966,0.869,0.979 C0.821,0.986,0.773,0.992,0.726,0.995 L0.712,0.996 L0.694,0.997 C0.648,1,0.586,1,0.507,1 L0.501,1 L0.464,1 C0.385,1,0.325,0.998,0.283,0.995 C0.234,0.992,0.184,0.987,0.133,0.979 C0.081,0.966,0.05,0.928,0.039,0.865 C0.023,0.77,0.047,0.689,0.037,0.633 C0.031,0.595,0.023,0.552,0.013,0.505 C-0.006,0.365,-0.002,0.254,0.024,0.17 C0.064,0.045,0.13,0.045,0.174,0.028 L0.175,0.028 C0.204,0.017,0.303,0.009,0.474,0.005 L0.501,0.005';

  const ISLAND_BG = 'rgb(247, 243, 223)';
  const ISLAND_STROKE = '#c4b89e';

  /** 隐藏比显示慢 100ms：鼠标移到气泡的间隙里不至于闪烁。 */
  const HIDE_DELAY = 100;

  // $props.id() 是 Svelte 5.33 的 SSR 安全 id（§5.8），不用 Math.random()。
  const instanceId = $props.id();
  const rawId = instanceId.replace(/[^a-zA-Z0-9_-]/g, '');
  const tooltipId = `animal-tooltip-${rawId}`;
  const clipId = `animal-tooltip-clip-${rawId}`;

  let open = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function show() {
    if (timer) clearTimeout(timer);
    open = true;
  }

  function hide() {
    timer = setTimeout(() => {
      open = false;
    }, HIDE_DELAY);
  }

  function toggle() {
    if (timer) clearTimeout(timer);
    open = !open;
  }

  $effect(() => () => {
    if (timer) clearTimeout(timer);
  });

  const isIsland = $derived(variant === 'island');
  const rootClass = $derived(cx('animal-tooltip', className, klass));
  const bubbleClass = $derived(
    [
      'animal-tooltip__bubble',
      `animal-tooltip__bubble--${placement}`,
      isIsland && 'animal-tooltip__bubble--island',
      bordered ? 'animal-tooltip__bubble--bordered' : 'animal-tooltip__bubble--borderless',
    ]
      .filter(Boolean)
      .join(' '),
  );

  const triggerHandlers = $derived(
    trigger === 'hover'
      ? { onmouseenter: show, onmouseleave: hide }
      : trigger === 'focus'
        ? { onfocusin: show, onfocusout: hide }
        : { onclick: toggle },
  );
</script>

{#snippet bubbleContent()}
  <span data-part="content" class="animal-tooltip__content">
    {#if typeof title === 'function'}
      {@render title()}
    {:else}
      {title}
    {/if}
  </span>
{/snippet}

<div {...rest} data-part="root" class={rootClass}>
  <span
    {...triggerHandlers}
    data-part="trigger"
    class="animal-tooltip__trigger"
    aria-describedby={open ? tooltipId : undefined}
  >
    {@render children?.()}
  </span>

  <div
    data-part="bubble"
    class={bubbleClass}
    data-state={open ? 'open' : 'closed'}
    role="tooltip"
    id={tooltipId}
    aria-hidden={!open}
    onmouseenter={trigger === 'hover' ? show : undefined}
    onmouseleave={trigger === 'hover' ? hide : undefined}
  >
    {#if isIsland}
      <div data-part="islandBody" class="animal-tooltip__island-body">
        <svg
          data-part="islandSvg"
          class="animal-tooltip__island-svg"
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={ISLAND_CLIP_PATH}></path>
            </clipPath>
          </defs>
          {#if bordered}
            <path
              d={ISLAND_CLIP_PATH}
              fill={ISLAND_BG}
              stroke={ISLAND_STROKE}
              stroke-width={2}
              vector-effect="non-scaling-stroke"
              stroke-linejoin="round"
            ></path>
          {/if}
        </svg>
        <div
          data-part="islandContent"
          class="animal-tooltip__island-content"
          style:clip-path={`url(#${clipId})`}
        >
          {@render bubbleContent()}
        </div>
      </div>
    {:else}
      {@render bubbleContent()}
    {/if}
  </div>
</div>
