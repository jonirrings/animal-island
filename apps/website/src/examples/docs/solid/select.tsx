/**
 * Select 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Select 页面：variant 弹出方式、默认状态、
 * 自定义占位文本、禁用、allowClear 与 showSearch（含 notFoundContent）。
 */

import { Select } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

const fishOptions = [
  { key: 'fish1', label: '鲈鱼' },
  { key: 'fish2', label: '鲷鱼' },
  { key: 'fish3', label: '草鱼' },
  { key: 'fish4', label: '龙睛鱼' },
  { key: 'fish5', label: '神仙鱼' },
];

const flowerOptions = [
  { key: 'flower1', label: '樱花' },
  { key: 'flower2', label: '玫瑰' },
  { key: 'flower3', label: '向日葵' },
  { key: 'flower4', label: '薰衣草' },
  { key: 'flower5', label: '郁金香' },
];

const fruitOptions = [
  { key: 'fruit1', label: '草莓' },
  { key: 'fruit2', label: '蓝莓' },
  { key: 'fruit3', label: '桃子' },
  { key: 'fruit4', label: '樱桃' },
  { key: 'fruit5', label: '猕猴桃' },
];

const field = {
  display: 'flex',
  'flex-direction': 'column',
  gap: '14px',
  'max-width': '280px',
} as const;

export default function SelectExample(): JSX.Element {
  const [fish, setFish] = createSignal('fish1');
  const [flower, setFlower] = createSignal('');
  const [fruit, setFruit] = createSignal('fruit2');
  const [placeholderFruit, setPlaceholderFruit] = createSignal('');
  const [disabledFlower, setDisabledFlower] = createSignal('flower2');
  const [clearFish, setClearFish] = createSignal('fish3');
  const [clearFlower, setClearFlower] = createSignal('flower4');
  const [searchFish, setSearchFish] = createSignal('');
  const [searchFruit, setSearchFruit] = createSignal('');

  return (
    <>
      {label('variant 弹出方式')}
      {row(
        <>
          <div style={field}>
            <p class="docs-preview__note">default（默认）</p>
            <Select options={fishOptions} value={fish()} onChange={setFish} ariaLabel="鱼类" />
          </div>
          <div style={field}>
            <p class="docs-preview__note">game</p>
            <Select
              options={fruitOptions}
              value={fruit()}
              onChange={setFruit}
              variant="game"
              ariaLabel="水果"
            />
          </div>
        </>,
      )}

      {label('默认状态')}
      <div style={field}>
        <p class="docs-preview__note">
          当前选中：
          {fishOptions.find((option) => option.key === fish())?.label ?? '（空）'}
        </p>
        <Select options={fishOptions} value={fish()} onChange={setFish} ariaLabel="默认状态" />
      </div>

      {label('自定义占位文本')}
      <div style={field}>
        <Select
          options={flowerOptions}
          value={flower()}
          onChange={setFlower}
          placeholder="请选择花朵"
          ariaLabel="请选择花朵"
        />
        <Select
          options={fruitOptions}
          value={placeholderFruit()}
          onChange={setPlaceholderFruit}
          placeholder="请选择水果"
          variant="game"
          ariaLabel="请选择水果"
        />
      </div>

      {label('禁用状态')}
      <div style={field}>
        <Select
          options={flowerOptions}
          value={disabledFlower()}
          onChange={setDisabledFlower}
          disabled
          ariaLabel="禁用的花朵选择"
        />
      </div>

      {label('allowClear 一键清空')}
      {row(
        <>
          <div style={field}>
            <Select
              options={fishOptions}
              value={clearFish()}
              onChange={setClearFish}
              allowClear
              ariaLabel="可清除的鱼类选择"
            />
          </div>
          <div style={field}>
            <Select
              options={flowerOptions}
              value={clearFlower()}
              onChange={setClearFlower}
              allowClear
              ariaLabel="可清除的花朵选择"
            />
          </div>
        </>,
      )}

      {label('showSearch 输入关键字过滤')}
      <div style={field}>
        <Select
          options={fishOptions}
          value={searchFish()}
          onChange={setSearchFish}
          showSearch
          placeholder="搜索鱼类"
          ariaLabel="搜索鱼类"
        />
        <Select
          options={fruitOptions}
          value={searchFruit()}
          onChange={setSearchFruit}
          showSearch
          notFoundContent={<span>没有这种水果</span>}
          placeholder="试试输入不存在的名字"
          ariaLabel="搜索水果，带自定义空状态"
        />
      </div>
    </>
  );
}
