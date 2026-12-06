<script lang="ts">
  /**
   * 一组样式示例卡片 —— 与参考站的 `ChartGalleryItem` 对应。
   *
   * 第一组示例额外带入场控制（时长选择 + 重播），位置与顺序照原版：
   * 查看配置在左，时长与重播在右。
   *
   * 重播靠 `{#key}` 把图表整个重建 —— 相位机在挂载时才开始观测，重建即重新
   * 入场。与其它三个框架同一做法（React 的 key / Vue 的 vnode key /
   * Solid 的 keyed Show）。
   */
  import { Chart, CodeBlock, Select } from '@animal-island/svelte';
  import type { Snippet } from 'svelte';

  import type { ChartExampleProps } from '../chart/index';

  let {
    example,
    code,
    codeOf,
    children,
    linked = false,
    replayable = false,
    moreHref = '',
    moreLabel = '',
  }: {
    example: ChartExampleProps;
    /** 「查看配置」里展示的源码，由调用方算好传入（各框架模板不同） */
    code: string;
    /** 按当前 props 重新生成源码：入场时长变化时「查看配置」要同步 */
    codeOf?: (props: ChartExampleProps) => string;
    /** 额外控件，放在图与操作区之间（读数切换演示用） */
    children?: Snippet;
    linked?: boolean;
    replayable?: boolean;
    moreHref?: string;
    moreLabel?: string;
  } = $props();

  /** 入场时长选项 —— 与参考站的 `entryDurations` 逐字一致。 */
  const durations = [
    { key: 'default', label: '入场 · 默认' },
    { key: '1200', label: '入场 · 1.2 秒' },
    { key: '2000', label: '入场 · 2 秒' },
  ];

  let duration = $state('default');
  let round = $state(0);

  // `default` 不传 prop，让组件用自己的默认值；其余转成数字。
  const entryDuration = $derived(duration === 'default' ? undefined : Number(duration));
  // key 变化即重建；时长与轮次都算进去，重播与换时长是同一件事。
  const stamp = $derived(`${duration}-${round}`);
  // 「查看配置」要跟着当前时长走：选了 2 秒，复制的代码里也该是 2 秒。
  const currentProps = $derived(
    entryDuration === undefined ? example : { ...example, entryDuration },
  );
  const source = $derived(codeOf ? codeOf(currentProps) : code);
</script>

<article class="docs-chart-gallery__item" aria-label={`${example.title}示例`}>
  <!-- keyed：换时长 / 重播靠它重建；不按 replayable 分叉 ——
       「关闭读数动画」只换 props，不该重建图表（原版也不重建）。 -->
  {#key stamp}
    <Chart {...example} entryDuration={entryDuration} />
  {/key}

  {@render children?.()}

  <div class="docs-chart-gallery__actions">
    <details class="docs-chart-gallery__code">
      <summary>查看配置</summary>
      <CodeBlock code={source} />
    </details>

    {#if replayable}
      <Select
        options={durations}
        value={duration}
        ariaLabel="入场动画时长"
        onChange={(next) => {
          duration = next;
          round += 1;
        }}
      />
      <button
        type="button"
        class="animal-btn animal-btn--default animal-btn--small"
        onclick={() => (round += 1)}
      >
        重播入场动画
      </button>
    {/if}

    {#if linked}
      <a href={moreHref}>{moreLabel}</a>
    {/if}
  </div>
</article>
