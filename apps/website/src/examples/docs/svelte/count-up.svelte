<script lang="ts">
  /**
   * CountUp 组件的文档示例。
   *
   * 段落顺序对齐参考站 animal-island-ui/demo/components/CountUp：
   * 游戏结算 → 累加计数 → 庆祝动效 → 格式化 → 缓动曲线 → 尺寸 / 风格 / 边框 → children 渲染函数。
   *
   * 整块重播靠 {#key} 换实例，与 React 换 key 等价。
   */
  import { Button, CountUp } from '@animal-island/svelte';

  const SCORES = [1320, 2480, 960, 3060];

  /** 每捡一次材料固定增加的数量 */
  const WOOD_PER_PICK = 15;

  const pickScore = (current: number) => {
    const next = SCORES[Math.floor(Math.random() * SCORES.length)];
    return next === current ? SCORES[(SCORES.indexOf(next) + 1) % SCORES.length] : next;
  };

  let scoreRound = $state(1);
  let score = $state(SCORES[0]);
  let wood = $state(0);
  let celebrateRound = $state(1);
  let celebrateScore = $state(2480);
  let formatRound = $state(1);
  let easingRound = $state(1);

  const settle = () => {
    score = pickScore(score);
    scoreRound += 1;
  };
  const replayCelebrate = () => {
    celebrateScore = pickScore(celebrateScore);
    celebrateRound += 1;
  };
</script>

<p class="docs-demo__label">游戏结算：从 0 滚到本局总分，结束时庆祝一下</p>
{#key scoreRound}
  <CountUp
    isCounting
    end={score}
    duration={2}
    thousandsSeparator=","
    suffix="分"
    size="large"
    variant="island"
    celebrate
  />
{/key}
<div style="margin-top:12px">
  <Button size="small" onclick={settle}>再来一局</Button>
</div>

<p class="docs-demo__label">累加计数：每捡一次木头 +15，接着上一个数往上滚</p>
<div class="docs-preview__row">
  <CountUp
    isCounting
    start={Math.max(0, wood - WOOD_PER_PICK)}
    end={wood}
    duration={0.6}
    suffix=" 木头"
  />
  <Button size="small" onclick={() => (wood += WOOD_PER_PICK)}>捡到木头 +{WOOD_PER_PICK}</Button>
  <Button size="small" onclick={() => (wood = 0)}>重置</Button>
</div>

<p class="docs-demo__label">庆祝动效：celebrate 开启，传 text 可以放任意文案</p>
{#key celebrateRound}
  <div class="docs-preview__row">
    <CountUp isCounting end={celebrateScore} duration={1.6} suffix="分" celebrate />
    <CountUp isCounting end={celebrateScore} duration={1.6} suffix="分" celebrate={{ text: '完美！' }} />
    <CountUp isCounting end={celebrateScore} duration={1.6} suffix="分" celebrate={{ text: '当当！' }} />
  </div>
{/key}
<div style="margin-top:12px">
  <Button size="small" onclick={replayCelebrate}>重播</Button>
</div>

<p class="docs-demo__label">格式化：千分位 / 小数位 / 前后缀</p>
{#key formatRound}
  <div class="docs-preview__row">
    <CountUp isCounting end={1320} duration={1.5} thousandsSeparator="," />
    <CountUp isCounting end={1320.5} duration={1.5} decimalPlaces={1} thousandsSeparator="," />
    <CountUp isCounting end={88} duration={1.5} prefix="¥" />
    <CountUp isCounting end={99.9} duration={1.5} decimalPlaces={1} decimalSeparator="," suffix="分" />
  </div>
{/key}
<div style="margin-top:12px">
  <Button size="small" onclick={() => (formatRound += 1)}>重播</Button>
</div>

<p class="docs-demo__label">缓动曲线（同为 2 秒 7890 分）</p>
{#key easingRound}
  <div class="docs-preview__row">
    <CountUp isCounting end={7890} duration={2} easing="linear" thousandsSeparator="," />
    <CountUp isCounting end={7890} duration={2} easing="easeOutCubic" thousandsSeparator="," />
    <CountUp isCounting end={7890} duration={2} easing="easeOutExpo" thousandsSeparator="," />
  </div>
{/key}
<div style="margin-top:12px">
  <Button size="small" onclick={() => (easingRound += 1)}>重播</Button>
</div>

<p class="docs-demo__label">尺寸 / 风格 / 边框</p>
<div class="docs-preview__row">
  <CountUp isCounting end={960} duration={1.5} size="small" />
  <CountUp isCounting end={960} duration={1.5} />
  <CountUp isCounting end={960} duration={1.5} size="large" />
  <CountUp isCounting end={960} duration={1.5} variant="island" />
  <CountUp isCounting end={960} duration={1.5} variant="island" bordered />
</div>

<p class="docs-demo__label">children 渲染函数：接管数字渲染，reset 可用来重播</p>
{#snippet levelRender({ value, reset })}
  <Button size="small" type="dashed" onclick={() => reset()}>{Math.round(value)} 关 · 点我重播</Button>
{/snippet}
<CountUp end={86} isCounting duration={1.2} children={levelRender} />
