import {
  CANDLE_FEATURES,
  type ChartCandleAnchor,
  type ChartCandleFeature,
} from '@animal-island/core';

/** 一条趋势线的两端。 */
export type CandleTrendLine = readonly [ChartCandleAnchor, ChartCandleAnchor];

import { Button } from '../button/index.js';
import { Switch } from '../switch/index.js';
import { cx } from '../internal/attrs.js';

/** 工具的中文名，与参考站一致。 */
const LABELS: Record<ChartCandleFeature, string> = {
  volume: '成交量',
  movingAverage: 'MA5 均线',
  drawing: '划线',
};

/**
 * K 线工具条：一个「高级模式」总开关 + 三个独立开关。
 *
 * 三个开关都能单选 —— 「只看均线」是常见诉求，强制整组开启会逼用户先打开
 * 成交量。高级模式只是「全开 / 全关」的快捷方式，自身不是独立状态。
 */
export function CandleToolbar({
  features,
  onChange,
  actions,
  className,
}: {
  features: readonly ChartCandleFeature[];
  onChange: (features: ChartCandleFeature[]) => void;
  /** 划线时的撤销等操作，排在工具开关之后 */
  actions?: React.ReactNode;
  className?: string;
}): React.ReactNode {
  const allOn = CANDLE_FEATURES.every((feature) => features.includes(feature));

  const toggle = (feature: ChartCandleFeature): void => {
    onChange(
      features.includes(feature)
        ? features.filter((item) => item !== feature)
        : // 按固定顺序重排：切换顺序不同不该让工具栏的按钮换位置。
          CANDLE_FEATURES.filter((item) => item === feature || features.includes(item)),
    );
  };

  return (
    <div
      className={cx('animal-chart__candle-toolbar', className)}
      data-part="candle-toolbar"
      role="group"
      aria-label="K 线工具"
    >
      <label className="animal-chart__candle-advanced">
        高级模式
        <Switch
          size="small"
          ariaLabel="高级模式"
          checked={allOn}
          onChange={(checked) => onChange(checked ? [...CANDLE_FEATURES] : [])}
        />
      </label>
      <div className="animal-chart__candle-features">
        {CANDLE_FEATURES.map((feature) => (
          <Button
            key={feature}
            size="small"
            className="animal-chart__candle-feature"
            aria-pressed={features.includes(feature)}
            data-feature={feature}
            onClick={() => toggle(feature)}
          >
            {LABELS[feature]}
          </Button>
        ))}
      </div>
      {actions}
    </div>
  );
}

/** 已画好的趋势线。不可见（端点定位失败）的跳过，不画到错位置。 */
export function TrendLines({
  lines,
  project,
  format,
}: {
  lines: readonly CandleTrendLine[];
  project: (anchor: ChartCandleAnchor) => { x: number; y: number } | undefined;
  format: (value: number) => string;
}): React.ReactNode {
  return (
    <>
      {lines.map((line, index) => {
        const from = project(line[0]);
        const to = project(line[1]);
        if (!from || !to) return null;
        return (
          <line
            key={`${line[0].label}-${line[1].label}-${index}`}
            className="animal-chart__trend-line"
            data-part="trend-line"
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
          >
            {/* 悬停能看到两端的确切价位；屏幕阅读器也能读出来 */}
            <title>{`${line[0].label} ${format(line[0].price)} → ${line[1].label} ${format(line[1].price)}`}</title>
          </line>
        );
      })}
    </>
  );
}
