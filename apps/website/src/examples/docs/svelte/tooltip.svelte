<script lang="ts">
  /**
   * Tooltip 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Tooltip 页面：hover 基础用法、island 有机气泡、
   * 12 个方向、click / focus 触发、多行内容。气泡是绝对定位，示例外面留出空间避免被裁掉。
   *
   * 纯文本走 title 字符串；富内容（含换行、高亮）走 title snippet。
   */
  import { Button, Tooltip } from '@animal-island/svelte';

  const stage = 'display:flex;flex-wrap:wrap;align-items:center;gap:24px;padding:36px 24px';
  const stageTight = 'display:flex;flex-wrap:wrap;align-items:center;gap:16px;padding:12px 24px 36px';
  const placementBox = 'display:flex;flex-direction:column;align-items:center;gap:12px';
  const placementRow = 'display:flex;gap:12px';
  const leftCol = 'display:flex;flex-direction:column;gap:12px;align-items:flex-start';
  const rightCol = 'display:flex;flex-direction:column;gap:12px;align-items:flex-end';
  const centerMark =
    'width:80px;height:80px;display:flex;align-items:center;justify-content:center;border-radius:16px;background:#f0e8d8;color:#a0936e;font-size:12px;font-weight:600;text-align:center;line-height:1.3;flex-shrink:0';
  const inputStyle =
    'padding:8px 16px;border-radius:50px;border:2px solid #c4b89e;background:rgb(247, 243, 223);font-family:inherit;font-size:14px;color:#725d42;outline:none';
</script>

{#snippet islandCaught()}
  <span>钓到<span style="color:#d4834a">石头</span>了！</span>
  <br />
  <span>竟然连这种都能钓起来…</span>
{/snippet}

{#snippet islandPlain()}
  <span>无边框有机气泡</span>
  <br />
  <span>圆点指示方向</span>
{/snippet}

{#snippet leftStartTitle()}
  <span>left-start</span>
  <br />
  <span>箭头在右侧</span>
  <br />
  <span>指向触发按钮</span>
{/snippet}

{#snippet leftTitle()}
  <span>left</span>
  <br />
  <span>箭头在右侧</span>
  <br />
  <span>指向触发按钮</span>
{/snippet}

{#snippet leftEndTitle()}
  <span>left-end</span>
  <br />
  <span>箭头在右侧</span>
  <br />
  <span>指向触发按钮</span>
{/snippet}

{#snippet rightStartTitle()}
  <span>right-start</span>
  <br />
  <span>箭头在左侧</span>
  <br />
  <span>指向触发按钮</span>
{/snippet}

{#snippet rightTitle()}
  <span>right</span>
  <br />
  <span>箭头在左侧</span>
  <br />
  <span>指向触发按钮</span>
{/snippet}

{#snippet rightEndTitle()}
  <span>right-end</span>
  <br />
  <span>箭头在左侧</span>
  <br />
  <span>指向触发按钮</span>
{/snippet}

{#snippet multiLineJsx()}
  <span>第一行文字</span>
  <br />
  <span>第二行文字</span>
  <br />
  <span>第三行文字</span>
{/snippet}

<p class="docs-demo__label">基础用法 — hover 触发</p>
<div style={stage}>
  <Tooltip title="提示文字">
    <Button type="primary" size="small">Hover 我</Button>
  </Tooltip>
</div>

<p class="docs-demo__label">风格 — island 不规则气泡</p>
<div style={stage}>
  <Tooltip title="标准矩形气泡" placement="top">
    <Button size="small">default</Button>
  </Tooltip>
  <Tooltip title="无边框矩形" placement="top" bordered={false}>
    <Button size="small">default 无边框</Button>
  </Tooltip>
  <Tooltip variant="island" bordered placement="top" title={islandCaught}>
    <Button size="small">island 有边框</Button>
  </Tooltip>
  <Tooltip variant="island" bordered={false} placement="top" title={islandPlain}>
    <Button size="small">island 无边框</Button>
  </Tooltip>
</div>

<p class="docs-demo__label">12 个方向</p>
<div style={stageTight}>
  <div style={placementBox}>
    <div style={placementRow}>
      <Tooltip title="top-start" placement="top-start">
        <Button size="small">top-start</Button>
      </Tooltip>
      <Tooltip title="top" placement="top">
        <Button size="small">top</Button>
      </Tooltip>
      <Tooltip title="top-end" placement="top-end">
        <Button size="small">top-end</Button>
      </Tooltip>
    </div>

    <div style="display:flex;align-items:center;gap:48px">
      <div style={leftCol}>
        <Tooltip title={leftStartTitle} placement="left-start">
          <Button size="small">left-start</Button>
        </Tooltip>
        <Tooltip title={leftTitle} placement="left">
          <Button size="small">left</Button>
        </Tooltip>
        <Tooltip title={leftEndTitle} placement="left-end">
          <Button size="small">left-end</Button>
        </Tooltip>
      </div>

      <div style={centerMark}>
        12<br />placements
      </div>

      <div style={rightCol}>
        <Tooltip title={rightStartTitle} placement="right-start">
          <Button size="small">right-start</Button>
        </Tooltip>
        <Tooltip title={rightTitle} placement="right">
          <Button size="small">right</Button>
        </Tooltip>
        <Tooltip title={rightEndTitle} placement="right-end">
          <Button size="small">right-end</Button>
        </Tooltip>
      </div>
    </div>

    <div style={placementRow}>
      <Tooltip title="bottom-start" placement="bottom-start">
        <Button size="small">bottom-start</Button>
      </Tooltip>
      <Tooltip title="bottom" placement="bottom">
        <Button size="small">bottom</Button>
      </Tooltip>
      <Tooltip title="bottom-end" placement="bottom-end">
        <Button size="small">bottom-end</Button>
      </Tooltip>
    </div>
  </div>
</div>

<p class="docs-demo__label">触发方式 — click</p>
<div style={stage}>
  <Tooltip title="点击触发，再点关闭" trigger="click" placement="bottom">
    <Button size="small">Click 触发</Button>
  </Tooltip>
</div>

<p class="docs-demo__label">触发方式 — focus</p>
<div style={stage}>
  <Tooltip title="聚焦时显示" trigger="focus" placement="right">
    <input type="text" placeholder="点击输入框聚焦" style={inputStyle} />
  </Tooltip>
</div>

<p class="docs-demo__label">多行内容</p>
<div style={stage}>
  <Tooltip title={multiLineJsx} placement="top">
    <Button size="small">多行 JSX</Button>
  </Tooltip>

  <Tooltip title={'第一行\n第二行\n第三行'} placement="top">
    <Button size="small">换行符 \n</Button>
  </Tooltip>

  <Tooltip
    title="这是一段比较长的提示文字，用来测试 Tooltip 的自动换行效果。当文字超过最大宽度时会自动换行。"
    placement="top"
  >
    <Button size="small">自动换行长文本</Button>
  </Tooltip>
</div>
