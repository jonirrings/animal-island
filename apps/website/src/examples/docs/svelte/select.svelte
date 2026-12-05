<script lang="ts">
  /**
   * Select 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Select 页面：variant 弹出方式、默认状态、
   * 自定义占位文本、禁用、allowClear 与 showSearch（含 notFoundContent）。
   */
  import { Select } from '@animal-island/svelte';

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

  const field = 'display:flex;flex-direction:column;gap:14px;max-width:280px';

  let fish = $state('fish1');
  let flower = $state('');
  let fruit = $state('fruit2');
  let placeholderFruit = $state('');
  let disabledFlower = $state('flower2');
  let clearFish = $state('fish3');
  let clearFlower = $state('flower4');
  let searchFish = $state('');
  let searchFruit = $state('');
</script>

{#snippet noFruit()}
  <span>没有这种水果</span>
{/snippet}

<p class="docs-demo__label">variant 弹出方式</p>
<div class="docs-preview__row">
  <div style={field}>
    <p class="docs-preview__note">default（默认）</p>
    <Select options={fishOptions} value={fish} onChange={(next) => (fish = next)} ariaLabel="鱼类" />
  </div>
  <div style={field}>
    <p class="docs-preview__note">game</p>
    <Select
      options={fruitOptions}
      value={fruit}
      onChange={(next) => (fruit = next)}
      variant="game"
      ariaLabel="水果"
    />
  </div>
</div>

<p class="docs-demo__label">默认状态</p>
<div style={field}>
  <p class="docs-preview__note">
    当前选中：{fishOptions.find((option) => option.key === fish)?.label ?? '（空）'}
  </p>
  <Select options={fishOptions} value={fish} onChange={(next) => (fish = next)} ariaLabel="默认状态" />
</div>

<p class="docs-demo__label">自定义占位文本</p>
<div style={field}>
  <Select
    options={flowerOptions}
    value={flower}
    onChange={(next) => (flower = next)}
    placeholder="请选择花朵"
    ariaLabel="请选择花朵"
  />
  <Select
    options={fruitOptions}
    value={placeholderFruit}
    onChange={(next) => (placeholderFruit = next)}
    placeholder="请选择水果"
    variant="game"
    ariaLabel="请选择水果"
  />
</div>

<p class="docs-demo__label">禁用状态</p>
<div style={field}>
  <Select
    options={flowerOptions}
    value={disabledFlower}
    onChange={(next) => (disabledFlower = next)}
    disabled
    ariaLabel="禁用的花朵选择"
  />
</div>

<p class="docs-demo__label">allowClear 一键清空</p>
<div class="docs-preview__row">
  <div style={field}>
    <Select
      options={fishOptions}
      value={clearFish}
      onChange={(next) => (clearFish = next)}
      allowClear
      ariaLabel="可清除的鱼类选择"
    />
  </div>
  <div style={field}>
    <Select
      options={flowerOptions}
      value={clearFlower}
      onChange={(next) => (clearFlower = next)}
      allowClear
      ariaLabel="可清除的花朵选择"
    />
  </div>
</div>

<p class="docs-demo__label">showSearch 输入关键字过滤</p>
<div style={field}>
  <Select
    options={fishOptions}
    value={searchFish}
    onChange={(next) => (searchFish = next)}
    showSearch
    placeholder="搜索鱼类"
    ariaLabel="搜索鱼类"
  />
  <Select
    options={fruitOptions}
    value={searchFruit}
    onChange={(next) => (searchFruit = next)}
    showSearch
    notFoundContent={noFruit}
    placeholder="试试输入不存在的名字"
    ariaLabel="搜索水果，带自定义空状态"
  />
</div>
