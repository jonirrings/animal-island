<script lang="ts">
  /**
   * Progress 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 progress 一个组件的形态展示。
   */
  import {
    Button,
    Progress,
  } from '@animal-island/svelte';
  import { stack } from './shared';

  let progressPercent = $state(40);

  // 「进度配色与海浪」区块：独立状态，不与上面的滑块共用。
  let appearancePercent = $state(45);
  let waveAnimated = $state(true);

  let uploadPercent = $state(0);
  let uploading = $state(false);
  let expPercent = $state(72);
  let uploadTimer: ReturnType<typeof setInterval> | undefined;

  const startUpload = () => {
    uploadPercent = 0;
    uploading = true;
    if (uploadTimer) clearInterval(uploadTimer);
    uploadTimer = setInterval(() => {
      if (uploadPercent >= 100) {
        if (uploadTimer) clearInterval(uploadTimer);
        setTimeout(() => {
          uploading = false;
        }, 600);
        return;
      }
      uploadPercent += 5;
    }, 220);
  };
</script>

<p class="docs-demo__label">经典场景 — 上传 / 经验 / 任务</p>
<div style="display:grid;gap:18px;width:100%;max-width:560px">
  <div>
    <div style="font-size:12px;color:#9f927d;margin-bottom:4px;font-weight:600">岛屿截图上传</div>
    <Progress percent={uploadPercent} infoFormat={(percent) => (percent >= 100 ? '上传完成 ✓' : `${Math.round(percent)}%`)} />
    <div style="margin-top:8px">
      <Button size="small" type="primary" disabled={uploading} onclick={startUpload}>
        {uploading ? '上传中…' : '开始上传'}
      </Button>
    </div>
  </div>
  <div>
    <div style="font-size:12px;color:#9f927d;margin-bottom:4px;font-weight:600">岛屿评价经验</div>
    <Progress percent={expPercent} infoFormat={(percent) => `${Math.round((percent / 100) * 5000)} / 5000 星`} />
    <div style="margin-top:8px;display:flex;gap:8px">
      <Button size="small" onclick={() => (expPercent = Math.max(0, expPercent - 10))}>−10</Button>
      <Button size="small" onclick={() => (expPercent = Math.min(100, expPercent + 10))}>+10</Button>
    </div>
  </div>
  <div>
    <div style="font-size:12px;color:#9f927d;margin-bottom:4px;font-weight:600">今日 DIY 任务</div>
    <Progress percent={60} infoFormat={(percent) => `${Math.round((percent / 100) * 10)} / 10`} />
  </div>
</div>
<p class="docs-demo__label">基础用法（25 / 50 / 100）</p>
<div style={stack}>
  <Progress percent={25} />
  <Progress percent={50} />
  <Progress percent={100} />
</div>
<p class="docs-demo__label">受控 percent</p>
<div class="docs-preview__row">
  <Button size="small" onclick={() => (progressPercent = Math.max(0, progressPercent - 10))}>-10</Button>
  <Button size="small" onclick={() => (progressPercent = Math.min(100, progressPercent + 10))}>+10</Button>
</div>
<Progress percent={progressPercent} />
<p class="docs-demo__label">size 尺寸</p>
<div style={stack}>
  <Progress percent={40} size="small" />
  <Progress percent={60} size="middle" />
  <Progress percent={80} size="large" />
</div>
<p class="docs-demo__label">wave 波浪装饰</p>
<Progress percent={35} wave />
<p class="docs-demo__label">infoPosition 文字位置</p>
<div style={stack}>
  <Progress percent={50} infoPosition="right" />
  <Progress percent={50} infoPosition="top" />
  <Progress percent={50} infoPosition="inside" />
</div>
<p class="docs-demo__label">variant 场景图（4 种全展开）</p>
<div style={stack}>
  <Progress percent={70} variant="sweet-corner" />
  <Progress percent={70} variant="forest-grove" />
  <Progress percent={70} variant="starry-camp" />
  <Progress percent={70} variant="coffee-break" />
</div>
<p class="docs-demo__label">tone 预设配色（mint / yellow / green / brown / pink）</p>
<div style={stack}>
  <Progress percent={70} tone="mint" />
  <Progress percent={70} tone="yellow" />
  <Progress percent={70} tone="green" />
  <Progress percent={70} tone="brown" />
  <Progress percent={70} tone="pink" />
</div>
<p class="docs-demo__label">tone 的完成态（100% 各自提亮）</p>
<div style={stack}>
  <Progress percent={100} tone="yellow" />
  <Progress percent={100} tone="green" />
  <Progress percent={100} tone="brown" />
  <Progress percent={100} tone="pink" />
</div>
<p class="docs-demo__label">完成态 / 自定义颜色</p>
<div style={stack}>
  <Progress percent={100} />
  <Progress percent={45} color="#889df0" />
</div>
<p class="docs-demo__label">duration=0 关闭动画 / showInfo=false 只渲染条</p>
<div style={stack}>
  <Progress percent={65} duration={0} />
  <Progress percent={65} showInfo={false} />
</div>
<p class="docs-demo__label">infoFormat 自定义文案</p>
<div style={stack}>
  <Progress percent={60} infoFormat={(percent) => `${percent / 10} / 10 任务`} />
  <Progress percent={72} infoFormat={(percent) => `经验 ${percent}/100`} />
</div>
<p class="docs-demo__label">进度配色与海浪（可控制）</p>
<div class="docs-preview__row">
  {#each [0, 45, 100] as value (value)}
    <Button size="small" onclick={() => (appearancePercent = value)}>{value}%</Button>
  {/each}
  <Button size="small" onclick={() => (waveAnimated = !waveAnimated)}>
    {waveAnimated ? '暂停海浪' : '播放海浪'}
  </Button>
</div>
<p class="docs-demo__label">自定义颜色，完成后保持原色</p>
<div style={stack}>
  <Progress percent={appearancePercent} color="#e59266" ariaLabel="蜜桃色进度" />
  <Progress percent={appearancePercent} color="#8ac68a" ariaLabel="草绿色进度" />
  <Progress percent={appearancePercent} color="#b77dee" ariaLabel="紫色进度" />
</div>
<p class="docs-demo__label">海浪三档尺寸，0% / 100% 自动静止</p>
<div style={stack}>
  <Progress
    percent={appearancePercent}
    wave
    animated={waveAnimated}
    size="small"
    ariaLabel="小号海浪进度"
  />
  <Progress percent={appearancePercent} wave animated={waveAnimated} ariaLabel="海浪进度" />
  <Progress
    percent={appearancePercent}
    wave
    animated={waveAnimated}
    size="large"
    color="#82d5bb"
    ariaLabel="大号海浪进度"
  />
</div>
