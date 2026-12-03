<script lang="ts">
  /**
   * 文档站示例（Svelte）。
   *
   * Svelte 的 children 是 snippet，组件直接写内容即可；需要「数组形式」的
   * 组件（AvatarGroup 的 items、Tabs 的 items[].children）用 `{#snippet}`
   * 声明后按名字传值。
   */
  import {
    Avatar,
    AvatarGroup,
    Badge,
    Background,
    Button,
    Card,
    Collapse,
    Cursor,
    Divider,
    Footer,
    Input,
    NoData,
    Progress,
    Scrollbar,
    Skeleton,
    Tabs,
    Tag,
    Title,
    Typewriter,
  } from '@animal-island/svelte';

  let { slug }: { slug: string } = $props();

  const chipStyle = 'display:inline-block;padding:8px 14px;background:#f5f0e6;border-radius:10px';
</script>

{#snippet tabOverview()}概览面板的内容。{/snippet}
{#snippet tabUsage()}用法面板的内容。{/snippet}
{#snippet tabApi()}API 面板的内容。{/snippet}

{#snippet memberA()}A{/snippet}
{#snippet memberB()}B{/snippet}
{#snippet memberC()}C{/snippet}
{#snippet memberD()}D{/snippet}
{#snippet memberE()}E{/snippet}

{#if slug === 'title'}
  <div class="docs-preview__row">
    <Title>海岛标题</Title>
    <Title variant="layer" color="app-pink">双层纸</Title>
    <Title variant="tab" color="app-teal" size="small">折角便签</Title>
  </div>
{:else if slug === 'button'}
  <div class="docs-preview__row">
    <Button type="primary">主按钮</Button>
    <Button>次按钮</Button>
    <Button type="dashed">虚线</Button>
    <Button type="text">文字</Button>
    <Button loading>加载中</Button>
    <Button disabled>禁用</Button>
  </div>
{:else if slug === 'divider'}
  <div style="width:100%">
    <Divider />
    <Divider type="squiggle" />
    <Divider type="wave-yellow" />
  </div>
{:else if slug === 'tag'}
  <div class="docs-preview__row">
    <Tag>默认</Tag>
    <Tag variant="solid" color="app-teal">实心</Tag>
    <Tag variant="outlined" color="app-pink" closable>可关闭</Tag>
    <Tag variant="dashed" color="app-yellow">虚线</Tag>
    <Tag disabled>禁用</Tag>
  </div>
{:else if slug === 'scrollbar'}
  <Scrollbar height="120px" width="260px" showTrack>
    <div style="padding:12px;font-size:13px;line-height:2">
      {#each Array.from({ length: 12 }, (_, index) => index) as index (index)}
        <div>第 {index + 1} 行内容</div>
      {/each}
    </div>
  </Scrollbar>
{:else if slug === 'background'}
  <Background type="grid" style="padding:24px;border-radius:12px">
    内容渲染在壁纸之上。
  </Background>
{:else if slug === 'footer'}
  <Footer year={2026} />
{:else if slug === 'input'}
  <div style="display:grid;gap:10px;max-width:320px">
    <Input placeholder="请输入" />
    <Input defaultValue="可清除的内容" allowClear />
    <Input defaultValue="校验失败" status="error" />
  </div>
{:else if slug === 'progress'}
  <div style="display:grid;gap:12px;width:100%">
    <Progress percent={60} />
    <Progress percent={35} wave />
    <Progress percent={100} infoPosition="inside" />
  </div>
{:else if slug === 'skeleton'}
  <div style="width:100%;max-width:360px">
    <Skeleton variant="paragraph" rows={4} />
  </div>
{:else if slug === 'no-data'}
  <NoData
    title="暂无数据"
    description="试试换个关键词，或稍后再来。"
    bordered
  >
    {#snippet extra()}
      <Button size="small">重试</Button>
    {/snippet}
  </NoData>
{:else if slug === 'card'}
  <div style="display:grid;gap:12px;width:100%">
    <Card>默认卡片</Card>
    <Card pattern="app-teal">带花纹的卡片</Card>
    <Card type="dashed">虚线卡片</Card>
  </div>
{:else if slug === 'collapse'}
  <div style="width:100%;max-width:420px">
    <Collapse question="什么是 Animal Island？" answer="一套手绘风格的四框架组件库。" />
    <Collapse question="默认展开" answer="这条默认是展开的。" defaultExpanded />
  </div>
{:else if slug === 'tabs'}
  <div style="width:100%;max-width:460px">
    <Tabs
      ariaLabel="示例标签页"
      items={[
        { key: 'overview', label: '概览', children: tabOverview },
        { key: 'usage', label: '用法', children: tabUsage },
        { key: 'api', label: 'API', children: tabApi },
      ]}
    />
  </div>
{:else if slug === 'avatar'}
  <div class="docs-preview__row">
    <Avatar size="small">小</Avatar>
    <Avatar src="/docs/scenes/sweet-corner.svg" alt="示例图片" />
    <Avatar size="large" shape="square">AB</Avatar>
  </div>
{:else if slug === 'avatar-group'}
  <AvatarGroup maxCount={3} items={[memberA, memberB, memberC, memberD, memberE]} />
{:else if slug === 'badge'}
  <div class="docs-preview__row">
    <Badge count={5}><span style={chipStyle}>消息</span></Badge>
    <Badge count={100}><span style={chipStyle}>收件箱</span></Badge>
    <Badge dot><span style={chipStyle}>通知</span></Badge>
  </div>
{:else if slug === 'cursor'}
  <Cursor forceAll={false}>
    <div style="padding:18px 22px;background:#fffdf7;border-radius:12px">
      把鼠标移到这块区域上，光标会变成手绘箭头。
    </div>
  </Cursor>
{:else if slug === 'typewriter'}
  <div style="font-size:16px;line-height:1.8">
    <Typewriter speed={60}>这段文字会逐字显示，且没有任何外层包裹元素。</Typewriter>
  </div>
{:else}
  <p class="docs-empty">该组件暂无实时预览。</p>
{/if}
