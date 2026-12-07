<script lang="ts">
  /**
   * Chart 契约夹具。数据与其余三个框架共用 tests/fixtures/chart-data.ts ——
   * 19 种类型的输入形状不同，四份夹具喂同一份数据，测试结果才有可比性。
   */
  import { Chart, type ChartProps } from '@animal-island/svelte';

  import {
    UNKNOWN_TYPE,
    chartCategoriesFor,
    chartRangeFor,
    chartRegionsFor,
    chartSeriesFor,
  } from '../chart-data.js';

  interface Props {
    type?: string;
    preset?: string;
    empty?: boolean;
    loading?: boolean;
    noAxes?: boolean;
    noLegend?: boolean;
    noTooltip?: boolean;
    labels?: boolean;
    stacked?: boolean;
    smooth?: boolean;
    animated?: boolean;
    entryDuration?: number;
    /** `'advanced'` 或工具列表；透传给 Chart */
    defaultCandleFeatures?: 'advanced' | ('volume' | 'movingAverage' | 'drawing')[];
  }

  let {
    type = 'column',
    preset,
    empty = false,
    loading = false,
    noAxes = false,
    noLegend = false,
    noTooltip = false,
    labels = false,
    stacked = false,
    smooth = false,
    animated = false,
    entryDuration = 800,
    defaultCandleFeatures,
  }: Props = $props();

  const resolved = $derived(type === UNKNOWN_TYPE ? UNKNOWN_TYPE : type);
  const range = $derived(chartRangeFor(resolved));

  let clicked = $state('');
</script>

<div style="padding: 20px">
  <Chart
    type={resolved as ChartProps['type']}
    series={empty ? [] : chartSeriesFor(resolved, preset ?? null)}
    categories={chartCategoriesFor(resolved)}
    title="月度统计"
    description="按月的访问与下单"
    width={420}
    height={260}
    regions={chartRegionsFor(resolved)}
    min={range.min}
    max={range.max}
    legend={!noLegend}
    tooltip={!noTooltip}
    showAxes={!noAxes}
    showLabels={labels}
    {stacked}
    {smooth}
    {loading}
    {animated}
    {entryDuration}
    {defaultCandleFeatures}
    onDatumClick={(datum) => (clicked = `${datum.name}:${datum.value}`)}
  />
  {#if clicked}
    <output data-part="clicked">{clicked}</output>
  {/if}
</div>
