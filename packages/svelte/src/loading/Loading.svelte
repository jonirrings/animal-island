<script module lang="ts">
  import { createSnowflakes } from '@animal-island/core';

  const FLAKE_COUNT = 50;

  /**
   * 雪花参数在模块作用域算一次。
   *
   * `createSnowflakes` 用固定种子，所以结果确定：服务端与客户端一致，
   * 多个 Loading 实例共享同一组参数也不会出现「同屏两种雪」。
   */
  const FLAKES = createSnowflakes(FLAKE_COUNT);

  /** 帆船：船身整体缩小，缩放支点取船底中心，船底留在原处、水面不动。 */
  const BOAT_PIVOT_X = 24;
  const BOAT_PIVOT_Y = 39.32;
  const BOAT_SCALE = 0.8;

  const WAVE_PATH =
    'M4.85 43.15 C 8.68 41.24 10.59 45.07 14.42 43.15 C 18.25 41.24 20.17 45.07 24 43.15 ' +
    'C 27.83 41.24 29.75 45.07 33.58 43.15 C 37.41 41.24 39.32 45.07 43.15 43.15';

  /**
   * 波浪路径横跨 4.85 → 43.15，4 段等长（每段 9.575），整周期 38.3。
   * 把整条平移 -4.85 让第 0 份从画布原点开始，再按整周期铺开。
   */
  const WAVE_TILE = 38.3;
  const WAVE_OFFSETS = [-2, -1, 0, 1].map((index) => -4.85 + index * WAVE_TILE);

  /** 露出的波浪只取中间 3 个周期（28.74 单位），用嵌套 `<svg>` 硬切，不做渐变淡出。 */
  const WAVE_WINDOW_X = 9.63;
  const WAVE_WINDOW_W = 28.74;

  /** 波浪整体下沉一点，让船身与水面之间留出空隙。 */
  const WAVE_DROP = 1.2;
</script>

<script lang="ts">
  import { onDestroy, untrack } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import type { LoadingProps } from './types.js';

  let {
    type = 'snow',
    active = true,
    showBoat = true,
    tip,
    delay = 0,
    fadeDuration = 0.6,
    zIndex = 3000,
    className,
    class: klass,
    style,
    ...rest
  }: LoadingProps = $props();

  const isCircle = $derived(type === 'circle');

  // 初值直接由 props 推导：若从 false 起步，要等 effect 跑完才置 true，
  // 首帧会漏出遮罩底下的内容 —— 挂载瞬间就 active 的场景（页面级 Loading）
  // 会看到内容闪一下再被盖住。
  // svelte-ignore state_referenced_locally
  let shown = $state(active && delay === 0);
  let exiting = $state(false);
  let maskRadius = $state(0);
  let rootEl = $state<HTMLDivElement | null>(null);

  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    const nextActive = active;
    const nextDelay = delay;
    const nextFade = fadeDuration;

    if (showTimer !== undefined) {
      clearTimeout(showTimer);
      showTimer = undefined;
    }

    if (nextActive) {
      // 淡出途中恢复开启：取消卸载计时，立即回到不透明
      if (hideTimer !== undefined) {
        clearTimeout(hideTimer);
        hideTimer = undefined;
      }
      exiting = false;
      if (nextDelay === 0) {
        shown = true;
      } else {
        showTimer = setTimeout(() => {
          showTimer = undefined;
          shown = true;
        }, nextDelay);
      }
      return () => {
        if (showTimer !== undefined) {
          clearTimeout(showTimer);
          showTimer = undefined;
        }
      };
    }

    // active=false：只有显示过才进入退出阶段
    if (untrack(() => shown)) {
      exiting = true;
      hideTimer = setTimeout(() => {
        hideTimer = undefined;
        shown = false;
        exiting = false;
      }, nextFade * 1_000);
    }
    return undefined;
  });

  // 扩散半径需完全覆盖容器对角线，否则四角会残留一圈。
  // 单独一个 effect 而不并入退出分支：半径要在 data-masking 挂上之后才写入，
  // 这样自定义属性一定是从 0 变到目标值，transition 才真正插值。
  $effect(() => {
    const activeExiting = exiting;
    const circle = isCircle;

    if (!activeExiting || !circle) {
      maskRadius = 0;
      return;
    }

    const rect = rootEl?.getBoundingClientRect();
    const width = rect?.width || window.innerWidth;
    const height = rect?.height || window.innerHeight;
    maskRadius = Math.ceil(Math.hypot(width, height) / 2) + 50;
  });

  onDestroy(() => {
    if (showTimer !== undefined) clearTimeout(showTimer);
    if (hideTimer !== undefined) clearTimeout(hideTimer);
  });

  const rootClass = $derived(
    cx(
      'animal-loading',
      isCircle ? 'animal-loading--circle' : 'animal-loading--snow',
      className,
      klass,
    ),
  );

  const rootStyle = $derived.by(() => {
    const parts = [`z-index:${zIndex}`];
    if (isCircle) {
      parts.push(`--animal-loading-mask-duration:${fadeDuration}s`);
      parts.push(`--animal-loading-mask-r:${maskRadius}px`);
    }
    if (exiting && !isCircle) parts.push(`transition-duration:${fadeDuration}s`);
    if (style) parts.push(style);
    return parts.join(';');
  });

  const flakeStyle = (flake: (typeof FLAKES)[number]) =>
    `width:${flake.size}px;height:${flake.size}px;left:${flake.left};` +
    `animation-duration:${flake.duration}s;animation-delay:${flake.delay}s`;
</script>

{#if shown}
  <div
    {...rest}
    bind:this={rootEl}
    data-part="root"
    class={rootClass}
    style={rootStyle}
    data-exiting={exiting && !isCircle ? '' : undefined}
    data-masking={exiting && isCircle ? '' : undefined}
    role="status"
  >
    {#if isCircle}
      {#if showBoat}
        <svg
          viewBox="0 0 48 48"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          stroke="#2A2A2A"
          stroke-width="3.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          data-part="sailboat"
          class="animal-loading__sailboat"
          role="presentation"
          style="display:block;width:100%;height:auto"
        >
          <g
            transform={`translate(${BOAT_PIVOT_X} ${BOAT_PIVOT_Y}) scale(${BOAT_SCALE}) translate(${-BOAT_PIVOT_X} ${-BOAT_PIVOT_Y})`}
          >
            <g data-part="boat" class="animal-loading__boat">
              <path d="M22.08 9.64 L 22.08 27.83 L 9.64 27.83 Z" fill="#E76F51" />
              <path d="M25.92 6.76 L 25.92 27.83 L 39.32 27.83 Z" fill="#FAEDCD" />
              <path d="M24 4.85 L 24 29.75" stroke="#2A2A2A" stroke-width="3" />
              <path d="M7.72 31.66 L 40.28 31.66 L 35.49 39.32 L 12.51 39.32 Z" fill="#8B5E3C" />
              <circle cx="29.75" cy="17.3" r="1.53" fill="#E76F51" stroke="none" />
            </g>
          </g>

          <svg
            x={WAVE_WINDOW_X}
            y={0}
            width={WAVE_WINDOW_W}
            height={48}
            viewBox={`${WAVE_WINDOW_X} 0 ${WAVE_WINDOW_W} 48`}
          >
            <g transform={`translate(0 ${WAVE_DROP})`}>
              <g
                data-part="wave"
                class="animal-loading__wave"
                style="--animal-sailboat-wave-scroll:28.74px"
              >
                {#each WAVE_OFFSETS as offset (offset)}
                  <path
                    d={WAVE_PATH}
                    transform={`translate(${offset} 0)`}
                    stroke="#2A9D8F"
                    stroke-width="1.9"
                    fill="none"
                  />
                {/each}
              </g>
            </g>
          </svg>
        </svg>
      {/if}
    {:else}
      <div data-part="snow" class="animal-loading__snow" aria-hidden="true">
        {#each FLAKES as flake, index (index)}
          <span data-part="flake" class="animal-loading__flake" style={flakeStyle(flake)}></span>
        {/each}
      </div>
      <span data-part="vignette" class="animal-loading__vignette" aria-hidden="true"></span>
    {/if}

    {#if tip !== undefined}
      <div data-part="tip" class="animal-loading__tip">
        {#if typeof tip === 'string'}
          {tip}
        {:else}
          {@render tip()}
        {/if}
      </div>
    {:else}
      <span data-part="srOnly" class="animal-loading__sr-only">加载中</span>
    {/if}
  </div>
{/if}
