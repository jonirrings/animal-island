<script lang="ts">
  /**
   * 文档站示例（Svelte）。
   *
   * 与 React / Solid / Vue 版结构一一对应：分组标签 + 变体行。
   * 需要 snippet 的 prop（Button 的 icon、Input 的 prefix）用 `{#snippet}` 声明。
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
    Modal,
    NoData,
    Progress,
    Scrollbar,
    Skeleton,
    SkeletonAvatar,
    SkeletonButton,
    SkeletonInput,
    Tabs,
    Tag,
    Title,
    Typewriter,
  } from '@animal-island/svelte';
  import { SearchIcon, StarIcon, BellIcon, FlameIcon, GiftIcon, ImageIcon, CoffeeCupIcon, RabbitIcon, OwlIcon, CameraIcon, SunIcon, RainbowIcon, CloudIcon, LeafIcon, MushroomIcon, StrawberryIcon, DonutIcon, IcecreamIcon, CoffeeIcon, BalloonIcon, RocketIcon, SailboatIcon, MusicIcon, HeartIcon } from '@animal-island/svelte-icons';
  import type {
    BackgroundType,
    BadgeColor,
    CardColor,
    CardPattern,
    TagColor,
    TitleColor,
  } from '@animal-island/svelte';

  let { slug }: { slug: string } = $props();

  let modalOpen = $state<'base' | 'game' | 'footer' | 'notype' | 'mask' | null>(null);
  let progressPercent = $state(40);
  let skeletonLoading = $state(true);
  let tabKey = $state('overview');
  let noDataQuery = $state('星星');
  const noDataIslands = (query: string) =>
    ['薄荷岛', '蜜桃岛', '珊瑚岛'].filter((name) => name.includes(query));

  let tagItems = $state<{ name: string; color: TagColor }[]>([
    { name: 'Apple', color: 'app-pink' },
    { name: 'Banana', color: 'app-yellow' },
    { name: 'Grape', color: 'purple' },
    { name: 'Blueberry', color: 'app-blue' },
    { name: 'Mint', color: 'app-teal' },
    { name: 'Lime', color: 'lime-green' },
    { name: 'Orange', color: 'app-orange' },
  ]);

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

  /** 与 Card / Tag / Badge / Title 同源的十色板 + default。 */
  const PALETTE: [string, string][] = [
    ['default', '默认'],
    ['app-pink', '应用粉'],
    ['purple', '紫色'],
    ['app-blue', '应用蓝'],
    ['app-yellow', '应用黄'],
    ['app-orange', '应用橙'],
    ['app-teal', '应用青'],
    ['app-green', '应用绿'],
    ['app-red', '应用红'],
    ['lime-green', '青柠绿'],
    ['yellow-green', '黄绿色'],
    ['brown', '棕色'],
    ['warm-peach-pink', '暖桃粉'],
  ];

  const TITLE_COLORS = PALETTE.map(([value]) => value as TitleColor);
  const CARD_COLORS = PALETTE.map(([value]) => value as CardColor);
  const TAG_COLORS = PALETTE.map(([value]) => value as TagColor);
  const CARD_PATTERNS = ['none', ...CARD_COLORS] as CardPattern[];
  const BADGE_COLORS: BadgeColor[] = PALETTE.filter(([value]) => value !== 'default').map(
    ([value]) => value as BadgeColor,
  );
  const TAG_VARIANTS = ['soft', 'solid', 'outlined', 'dashed'] as const;

  const BACKGROUND_TYPES: [BackgroundType, string][] = [
    ['default', '奶油色波点'],
    ['grid', '网格'],
    ['dots-dark-green', '深绿波点'],
    ['sprinkles', '彩色针糖'],
    ['sweet-corner', '甜点街角'],
    ['coffee-break', '咖啡时光'],
    ['dots-pink', '应用粉'],
    ['dots-purple', '紫色'],
    ['dots-blue', '应用蓝'],
    ['dots-yellow', '应用黄'],
    ['dots-orange', '应用橙'],
    ['dots-teal', '应用青'],
    ['dots-green', '应用绿'],
    ['dots-red', '应用红'],
    ['dots-lime-green', '青柠绿'],
    ['dots-yellow-green', '黄绿色'],
    ['dots-brown', '棕色'],
    ['dots-warm-peach-pink', '暖桃粉'],
    ['dots-gray', '浅灰波点'],
  ];

  /** demo 同款图标头像墙：动物 / 天气 / 食物 / 物件混合。 */
  const ICON_AVATARS = [
    ImageIcon,
    CoffeeCupIcon,
    RabbitIcon,
    OwlIcon,
    CameraIcon,
    SunIcon,
    RainbowIcon,
    CloudIcon,
    StarIcon,
    LeafIcon,
    MushroomIcon,
    StrawberryIcon,
    DonutIcon,
    IcecreamIcon,
    CoffeeIcon,
    BalloonIcon,
    RocketIcon,
    SailboatIcon,
    MusicIcon,
    HeartIcon,
  ];

  const closeModal = () => {
    modalOpen = null;
  };

  const chipStyle = 'display:inline-block;padding:8px 14px;background:#f5f0e6;border-radius:10px';
  const stack = 'display:grid;gap:10px;width:100%';
  const field = 'display:grid;gap:8px;max-width:320px';
</script>

{#snippet tabOverview()}概览面板：展示组件的基本用法与默认表现。{/snippet}
{#snippet tabUsage()}用法面板：切换标签时只渲染当前项的内容。{/snippet}
{#snippet tabApi()}API 面板：props、事件与键盘行为都由契约定义。{/snippet}

{#snippet iconSearch()}<SearchIcon size={16} />{/snippet}
{#snippet suffixCom()}.com{/snippet}
{#snippet iconStar()}<StarIcon size={16} />{/snippet}
{#snippet avatarIcon()}<StarIcon size={22} />{/snippet}
{#snippet avatarImage()}<ImageIcon size={22} />{/snippet}
{#snippet bellIcon()}<BellIcon size={24} />{/snippet}
{#snippet bellDotIcon()}<BellIcon size={26} />{/snippet}
{#snippet giftBadge()}<GiftIcon size={12} />{/snippet}
{#snippet flameIcon()}<FlameIcon size={18} style="vertical-align:middle" />{/snippet}

{#snippet memberA()}A{/snippet}
{#snippet memberB()}B{/snippet}
{#snippet memberC()}C{/snippet}
{#snippet memberD()}D{/snippet}
{#snippet memberE()}E{/snippet}

{#snippet retryBtn()}<Button size="small">重试</Button>{/snippet}

{#snippet clearSearchBtn()}<Button size="small" onclick={() => (noDataQuery = '')}>清除搜索</Button>{/snippet}

{#snippet modalFooter()}
  <Button onclick={closeModal}>再想想</Button>
  <Button type="primary" danger onclick={closeModal}>确认搬家</Button>
{/snippet}

{#if slug === 'title'}
  <p class="docs-demo__label">全部类型（三种 variant）</p>
  <div class="docs-preview__row">
    <Title variant="ribbon">飘带类型</Title>
    <Title variant="layer">双层纸</Title>
    <Title variant="tab">折角便签</Title>
  </div>
  <p class="docs-demo__label">配色变体（13 色全展开）</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;width:100%">
    {#each PALETTE as [color, cn] (color)}
      <Title color={color as TitleColor} size="small">{cn}</Title>
    {/each}
  </div>
  <p class="docs-demo__label">size 尺寸</p>
  <div class="docs-preview__row">
    <Title size="small">Small</Title>
    <Title size="middle">Middle</Title>
    <Title size="large">Large</Title>
  </div>
  <p class="docs-demo__label">支持英文文案</p>
  <Title>LET'S PLAY!</Title>
  <p class="docs-demo__label">飘带 Ribbon</p>
  <Title variant="ribbon">飘带类型</Title>
  <p class="docs-demo__label">双层纸 Layer</p>
  <div class="docs-preview__row">
    <Title variant="layer" color="app-yellow">蜂蜜阳光</Title>
    <Title variant="layer" color="app-blue">海风信箱</Title>
  </div>
  <p class="docs-demo__label">折角便签 Tab</p>
  <div class="docs-preview__row">
    <Title variant="tab" color="lime-green">青柠苏打</Title>
    <Title variant="tab" color="brown">热可可</Title>
  </div>
{:else if slug === 'button'}
  <p class="docs-demo__label">type 类型</p>
  <div class="docs-preview__row">
    <Button type="primary">Primary</Button>
    <Button>Default</Button>
    <Button type="dashed">Dashed</Button>
    <Button type="text">Text</Button>
    <Button type="link">Link</Button>
  </div>
  <p class="docs-demo__label">danger / ghost / loading / disabled</p>
  <div class="docs-preview__row">
    <Button type="primary" danger>Danger</Button>
    <Button type="primary" ghost>Ghost</Button>
    <Button type="primary" loading>Loading</Button>
    <Button type="primary" disabled>Disabled</Button>
  </div>
  <p class="docs-demo__label">size 尺寸</p>
  <div class="docs-preview__row">
    <Button type="primary" size="small">Small</Button>
    <Button type="primary" size="middle">Middle</Button>
    <Button type="primary" size="large">Large</Button>
  </div>
  <p class="docs-demo__label">icon 图标</p>
  <div class="docs-preview__row">
    <Button type="primary" icon={iconSearch}>搜索</Button>
    <Button icon={iconStar}>收藏</Button>
  </div>
  <p class="docs-demo__label">block 块级</p>
  <div style="max-width:320px">
    <Button type="primary" block>Block</Button>
  </div>
  <p class="docs-demo__label">danger 组合</p>
  <div class="docs-preview__row">
    <Button type="primary" danger>Primary Danger</Button>
    <Button danger>Default Danger</Button>
    <Button type="dashed" danger>Dashed Danger</Button>
    <Button type="text" danger>Text Danger</Button>
    <Button type="link" danger>Link Danger</Button>
  </div>
{:else if slug === 'divider'}
  <p class="docs-demo__label">六种装饰</p>
  <div style="width:100%">
    <Divider />
    <Divider type="thin" />
    <Divider type="hairline" />
    <Divider type="wave-yellow" />
    <Divider type="squiggle" />
    <Divider type="ocean-wave" />
  </div>
  <p class="docs-demo__label">icon 图标循环</p>
  <div style="width:100%">
    <Divider icon={iconStar} iconSize={20} iconGap={16} />
  </div>
{:else if slug === 'tag'}
  <p class="docs-demo__label">variant 风格变体（含带图标标签）</p>
  <div class="docs-preview__row">
    <Tag variant="solid">solid</Tag>
    <Tag variant="outlined" color="app-blue">outlined</Tag>
    <Tag variant="soft" color="app-green">soft</Tag>
    <Tag variant="dashed" color="app-orange">dashed</Tag>
    <Tag variant="soft" color="app-red">{@render flameIcon()} hot</Tag>
  </div>
  <p class="docs-demo__label">size 尺寸</p>
  <div class="docs-preview__row">
    <Tag size="small" color="app-blue">small</Tag>
    <Tag size="medium" color="app-blue">medium</Tag>
    <Tag size="large" color="app-blue">large</Tag>
  </div>
  {#each TAG_VARIANTS as variant (variant)}
    <p class="docs-demo__label">color 颜色（{variant} · 13 色）</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;width:100%">
      {#each TAG_COLORS as color (color)}
        <Tag {variant} {color}>{color}</Tag>
      {/each}
    </div>
  {/each}
  <p class="docs-demo__label">closable 可关闭（点击 × 移除）</p>
  <div style="display:flex;flex-wrap:wrap;gap:8px;width:100%">
    {#each tagItems as item (item.name)}
      <Tag color={item.color} closable onClose={() => (tagItems = tagItems.filter((entry) => entry.name !== item.name))}>
        {item.name}
      </Tag>
    {/each}
    {#if tagItems.length === 0}
      <span style="font-size:12px;color:#a0936e">所有标签都已关闭</span>
    {/if}
  </div>
  <p class="docs-demo__label">onClick 可点击 / disabled</p>
  <div class="docs-preview__row">
    <Tag color="app-blue" onClick={() => {}}>可点击</Tag>
    <Tag variant="outlined" color="app-green" onClick={() => {}}>outlined 可点击</Tag>
    <Tag color="brown" onClick={() => {}} disabled>disabled</Tag>
  </div>
{:else if slug === 'scrollbar'}
  <p class="docs-demo__label">vertical（默认）</p>
  <Scrollbar height="110px" width="240px" showTrack>
    <div style="padding:12px;font-size:13px;line-height:2">
      {#each Array.from({ length: 10 }, (_, i) => i) as i (i)}
        <div>第 {i + 1} 行内容</div>
      {/each}
    </div>
  </Scrollbar>
  <p class="docs-demo__label">horizontal</p>
  <Scrollbar direction="horizontal" width="240px" height="70px" showTrack>
    <div style="width:720px;padding:12px;font-size:13px;white-space:nowrap">
      横向滚动的内容，总宽度远超容器，所以会出现横向滑块。
    </div>
  </Scrollbar>
  <p class="docs-demo__label">与原生滚动条对比</p>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;width:100%;max-width:520px">
    <div
      style="height:90px;overflow:auto;scrollbar-width:thin;padding:8px;font-size:13px;background:#fffdf7;border-radius:10px"
    >
      {#each Array.from({ length: 6 }, (_, i) => i) as i (i)}
        <div>原生第 {i + 1} 行</div>
      {/each}
    </div>
    <Scrollbar height="90px" showTrack>
      <div style="padding:8px;font-size:13px">
        {#each Array.from({ length: 6 }, (_, i) => i) as i (i)}
          <div>组件第 {i + 1} 行</div>
        {/each}
      </div>
    </Scrollbar>
  </div>
  <p class="docs-demo__label">showTrack + thumbColor（跟随主题变量）</p>
  <Scrollbar height="80px" width="240px" showTrack thumbColor="var(--animal-primary-color, #19c8b9)">
    <div style="padding:12px;font-size:13px">
      {#each Array.from({ length: 8 }, (_, i) => i) as i (i)}
        <div>第 {i + 1} 行</div>
      {/each}
    </div>
  </Scrollbar>
  <p class="docs-demo__label">thumbSize=0（隐藏滚动条，仍可滚动）</p>
  <Scrollbar height="80px" width="240px" thumbSize={0}>
    <div style="padding:12px;font-size:13px">
      {#each Array.from({ length: 8 }, (_, i) => i) as i (i)}
        <div>第 {i + 1} 行</div>
      {/each}
    </div>
  </Scrollbar>
{:else if slug === 'background'}
  <p class="docs-demo__label">全部 19 种类型（dots-* 底色对应 Card pattern-* 系列）</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;width:100%">
    {#each BACKGROUND_TYPES as [type, cn] (type)}
      <Background {type} style="padding:16px;border-radius:12px;min-height:84px;font-size:13px">
        <span style="display:block;font-weight:600">{type}</span>
        <span style="display:block;font-size:12px;opacity:0.85">{cn}</span>
      </Background>
    {/each}
  </div>
  <p class="docs-demo__label">承载内容（children 渲染在图案之上）</p>
  <Background type="sprinkles" style="padding:24px;border-radius:12px;min-height:100px">
    <span>卡片内容、表单、图表都可以放在这里</span>
  </Background>
{:else if slug === 'footer'}
  <p class="docs-demo__label">默认文案</p>
  <Footer />
  <p class="docs-demo__label">自定义文字与年份</p>
  <Footer text="保留所有权利。" year={2024} />
  <p class="docs-demo__label">自定义样式</p>
  <Footer text="保留所有权利。" year={2024} style="padding:16px;border-radius:12px" />
{:else if slug === 'input'}
  <p class="docs-demo__label">size 尺寸</p>
  <div style={field}>
    <Input size="small" placeholder="Small" />
    <Input size="middle" placeholder="Middle" />
    <Input size="large" placeholder="Large" />
  </div>
  <p class="docs-demo__label">allowClear</p>
  <div style={field}>
    <Input defaultValue="可清除的内容" allowClear />
    <Input defaultValue="禁用时不可清除" allowClear disabled />
  </div>
  <p class="docs-demo__label">prefix / suffix</p>
  <div style={field}>
    <Input placeholder="前缀图标" prefix={iconSearch} />
    <Input placeholder="后缀文字" suffix={suffixCom} />
  </div>
  <p class="docs-demo__label">status 校验状态</p>
  <div style={field}>
    <Input defaultValue="校验失败" status="error" />
    <Input defaultValue="需要注意" status="warning" />
  </div>
  <p class="docs-demo__label">shadow 投影</p>
  <div style="max-width:320px">
    <Input placeholder="带底部投影" shadow />
  </div>
  <p class="docs-demo__label">disabled 禁用</p>
  <div style="max-width:320px">
    <Input defaultValue="不可编辑" disabled />
  </div>
{:else if slug === 'progress'}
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
{:else if slug === 'skeleton'}
  <p class="docs-demo__label">text / circle / rect</p>
  <div class="docs-preview__row">
    <Skeleton width="160px" />
    <Skeleton variant="circle" widthValue={48} />
    <Skeleton variant="rect" widthValue={120} heightValue={72} />
  </div>
  <p class="docs-demo__label">paragraph 段落（rows / rowWidths）</p>
  <div style="width:100%;max-width:360px">
    <Skeleton variant="paragraph" rows={4} />
  </div>
  <p class="docs-demo__label">预设：Button / Input / Avatar</p>
  <div class="docs-preview__row">
    <SkeletonButton />
    <SkeletonInput />
    <SkeletonAvatar />
  </div>
  <p class="docs-demo__label">active=false 关闭流光</p>
  <Skeleton width="200px" active={false} />
  <p class="docs-demo__label">loading 切换（false 时渲染 children）</p>
  <Button size="small" onclick={() => (skeletonLoading = !skeletonLoading)}>
    {skeletonLoading ? '模拟加载完成' : '重新加载'}
  </Button>
  <div style="margin-top:12px;width:100%;max-width:320px">
    <Skeleton loading={skeletonLoading}>
      <p style="margin:0">内容已经加载完成，骨架屏切换为真实内容。</p>
    </Skeleton>
  </div>
{:else if slug === 'no-data'}
  <p class="docs-demo__label">default / search / simple</p>
  <div style={stack}>
    <NoData />
    <NoData variant="search" />
    <NoData variant="simple" title="没有内容" />
  </div>
  <p class="docs-demo__label">description + extra 操作区</p>
  <NoData title="暂无数据" description="试试换个关键词，或稍后再来。" extra={retryBtn} />
  <p class="docs-demo__label">bordered 边框</p>
  <NoData bordered title="带虚线边框" />
  <p class="docs-demo__label">size 三档</p>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%">
    <NoData size="small" bordered title="小尺寸" />
    <NoData size="medium" bordered title="标准尺寸" />
    <NoData size="large" bordered title="大尺寸" />
  </div>
  <p class="docs-demo__label">icon=null（仅文字）</p>
  <NoData icon={null} title="仅文字提示" description="图标、标题、说明与操作区都可以单独配置。" />
  <p class="docs-demo__label">搜索无结果 + extra 中的恢复动作</p>
  <div style="width:100%;max-width:360px">
    <Input placeholder="搜索岛屿名称" bind:value={noDataQuery} />
  </div>
  {#if noDataIslands(noDataQuery).length > 0}
    <ul aria-label="岛屿搜索结果" style="font-size:14px;line-height:1.9">
      {#each noDataIslands(noDataQuery) as name (name)}
        <li>{name}</li>
      {/each}
    </ul>
  {:else}
    <NoData
      variant="search"
      title={`没有找到“${noDataQuery}”`}
      description="试试其他名称，或清除条件查看全部岛屿。"
      extra={clearSearchBtn}
    />
  {/if}
{:else if slug === 'card'}
  <p class="docs-demo__label">type="default"（短文本 / 长文本）</p>
  <div style={stack}>
    <Card><p>基础卡片</p></Card>
    <Card style="max-width:560px">
      <p>长文本卡片示例：卡片组件适合展示一段介绍文字、列表内容或图文混排信息，内容过长时会自动换行并保持内边距一致。</p>
    </Card>
  </div>
  <p class="docs-demo__label">type="dashed"</p>
  <div style={stack}>
    <Card type="dashed"><p>虚线边框卡片</p></Card>
    <Card type="dashed" style="max-width:360px">
      <p>欢迎来到小岛！虚线边框适合用于轻量提示或次要信息展示。</p>
    </Card>
  </div>
  <p class="docs-demo__label">hoverable 启用 hover（默认关闭）</p>
  <Card hoverable style="max-width:260px"><p>鼠标移上来看看</p></Card>
  <p class="docs-demo__label">pattern — 风格花纹（14 种全展开）</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;width:100%">
    {#each CARD_PATTERNS as pattern (pattern)}
      <Card {pattern}>
        <div style="font-weight:700;font-size:14px;margin-bottom:4px">{pattern}</div>
        <div style="font-size:12px;opacity:0.85">{pattern === 'none' ? '无花纹' : PALETTE.find(([value]) => value === pattern)?.[1]}</div>
      </Card>
    {/each}
  </div>
  <p class="docs-demo__label">color 配色（13 色全展开）</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;width:100%">
    {#each CARD_COLORS as color (color)}
      <Card {color} style="padding:16px 20px">
        <div style="font-weight:700;font-size:14px;margin-bottom:4px">{color}</div>
        <div style="font-size:12px;opacity:0.85">{PALETTE.find(([value]) => value === color)?.[1]}</div>
      </Card>
    {/each}
  </div>
{:else if slug === 'collapse'}
  <p class="docs-demo__label">基础用法</p>
  <Collapse question="什么是 Animal Island？" answer="一套手绘风格的四框架组件库。" />
  <p class="docs-demo__label">defaultExpanded</p>
  <Collapse question="默认展开" answer="这条默认是展开的。" defaultExpanded />
  <p class="docs-demo__label">disabled</p>
  <Collapse question="禁用" answer="禁用时点击不切换。" disabled />
{:else if slug === 'tabs'}
  <p class="docs-demo__label">基础用法（方向键 / Home / End 导航）</p>
  <Tabs
    ariaLabel="示例标签页"
    items={[
      { key: 'overview', label: '概览', children: tabOverview },
      { key: 'usage', label: '用法', children: tabUsage },
      { key: 'api', label: 'API', children: tabApi },
    ]}
  />
  <p class="docs-demo__label">shadow=false</p>
  <Tabs
    ariaLabel="无阴影"
    shadow={false}
    items={[
      { key: 'overview', label: '概览', children: tabOverview },
      { key: 'usage', label: '用法', children: tabUsage },
      { key: 'api', label: 'API', children: tabApi },
    ]}
  />
  <p class="docs-demo__label">受控 activeKey + onChange</p>
  <Tabs
    ariaLabel="受控标签页"
    activeKey={tabKey}
    onChange={(key) => (tabKey = key)}
    items={[
      { key: 'overview', label: '概览', children: tabOverview },
      { key: 'usage', label: '用法', children: tabUsage },
      { key: 'api', label: 'API', children: tabApi },
    ]}
  />
  <p class="docs-preview__note">当前激活：{tabKey}</p>
  <p class="docs-demo__label">defaultActiveKey 非受控初值</p>
  <Tabs
    ariaLabel="默认激活用法"
    defaultActiveKey="usage"
    items={[
      { key: 'overview', label: '概览', children: tabOverview },
      { key: 'usage', label: '用法', children: tabUsage },
      { key: 'api', label: 'API', children: tabApi },
    ]}
  />
{:else if slug === 'avatar'}
  <p class="docs-demo__label">基础用法：文字 / 图标 / 图片三种形态</p>
  <div class="docs-preview__row">
    <Avatar>岛</Avatar>
    <Avatar icon={avatarImage} />
    <Avatar src="/docs/scenes/sweet-corner.svg" alt="岛屿风景" />
  </div>
  <p class="docs-demo__label">形状：圆形 / 方形</p>
  <div class="docs-preview__row">
    <Avatar shape="circle">圆</Avatar>
    <Avatar shape="circle" icon={avatarIcon} />
    <Avatar shape="square">方</Avatar>
    <Avatar shape="square" icon={avatarIcon} />
  </div>
  <p class="docs-demo__label">尺寸：预设三档 + 任意数值</p>
  <div class="docs-preview__row">
    <Avatar size="small">S</Avatar>
    <Avatar size="middle">M</Avatar>
    <Avatar size="large">L</Avatar>
    <Avatar size={64}>64</Avatar>
    <Avatar size={96} src="/docs/scenes/coffee-break.svg" alt="岛屿远眺" />
  </div>
  <p class="docs-demo__label">图片头像</p>
  <div class="docs-preview__row">
    <Avatar src="/docs/scenes/sweet-corner.svg" alt="示例图片" />
    <Avatar src="/docs/scenes/coffee-break.svg" alt="示例图片" size="large" />
  </div>
  <p class="docs-demo__label">加载失败回退（依次尝试 icon → 文字）</p>
  <div class="docs-preview__row">
    <Avatar src="/broken-avatar.png" icon={avatarIcon} />
    <Avatar src="/broken-avatar.png">岛</Avatar>
  </div>
  <p class="docs-demo__label">图标头像：20 个图标作为 children</p>
  <div style="display:flex;flex-wrap:wrap;gap:12px;width:100%">
    {#each ICON_AVATARS as Icon, index (index)}
      <Avatar size="middle"><Icon /></Avatar>
    {/each}
  </div>
{:else if slug === 'avatar-group'}
  <p class="docs-demo__label">maxCount=3 折叠为 +N</p>
  <AvatarGroup maxCount={3} items={[memberA, memberB, memberC, memberD, memberE]} />
  <p class="docs-demo__label">组级 size 下发给未指定尺寸的子项</p>
  <AvatarGroup size="small" items={[memberA, memberB, memberC]} />
  <p class="docs-demo__label">组级 shape / gap 透传</p>
  <AvatarGroup size="small" shape="square" gap={12} items={[memberA, memberB, memberC]} />
{:else if slug === 'badge'}
  <p class="docs-demo__label">基本：包裹图标 / 头像</p>
  <div class="docs-preview__row">
    <Badge count={5}><Avatar shape="square" size="large">{@render bellIcon()}</Avatar></Badge>
    <Badge count={12}><Avatar shape="square" size="large">狸</Avatar></Badge>
    <Badge count={giftBadge} color="purple"><Avatar shape="square" size="large">礼</Avatar></Badge>
  </div>
  <p class="docs-demo__label">count=0 默认隐藏，showZero 强制展示</p>
  <div class="docs-preview__row">
    <Badge count={0}><span style={chipStyle}>默认隐藏</span></Badge>
    <Badge count={0} showZero><span style={chipStyle}>showZero</span></Badge>
  </div>
  <p class="docs-demo__label">独立使用：不包裹任何元素</p>
  <div class="docs-preview__row">
    <Badge count={11} />
    <Badge count={25} color="app-teal" />
    <Badge count="新" color="app-orange" />
    <Badge count={0} showZero color="brown" />
  </div>
  <p class="docs-demo__label">封顶数字：超过 overflowCount（默认 99）显示为「99+」</p>
  <div class="docs-preview__row">
    <Badge count={99}><span style={chipStyle}>99</span></Badge>
    <Badge count={100}><span style={chipStyle}>100 → 99+</span></Badge>
    <Badge count={100} overflowCount={10}><span style={chipStyle}>10 封顶</span></Badge>
    <Badge count={1000} overflowCount={999}><span style={chipStyle}>999 封顶</span></Badge>
  </div>
  <p class="docs-demo__label">小红点（无具体数字）</p>
  <div class="docs-preview__row">
    <Badge dot><span style={chipStyle}>通知</span></Badge>
    <Badge dot color="app-green">{@render bellDotIcon()}</Badge>
    <Badge dot color="app-teal"><span style={chipStyle}>一段文字</span></Badge>
  </div>
  <p class="docs-demo__label">size 尺寸（medium / small）</p>
  <div class="docs-preview__row">
    <Badge count={5} size="medium"><span style={chipStyle}>M</span></Badge>
    <Badge count={5} size="small"><span style={chipStyle}>S</span></Badge>
    <Badge count={5} size="small" color="app-blue" />
  </div>
  <p class="docs-demo__label">color 多彩徽标（12 色全展开）</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:12px;width:100%">
    {#each BADGE_COLORS as color (color)}
      <div style="display:flex;align-items:center;gap:8px;font-size:12px">
        <Badge count={12} {color} />
        <span>{color}</span>
      </div>
    {/each}
  </div>
{:else if slug === 'cursor'}
  <p class="docs-demo__label">默认 forceAll（容器内所有元素都用手绘箭头）</p>
  <Cursor>
    <div style="padding:16px 20px;background:#fffdf7;border-radius:12px">
      鼠标移入后整块区域都是手绘箭头。
    </div>
  </Cursor>
  <p class="docs-demo__label">forceAll=false（交互元素保留 pointer）</p>
  <Cursor forceAll={false}>
    <div style="padding:16px 20px;background:#fffdf7;border-radius:12px">
      鼠标移入会变成手绘箭头，里面的链接仍是 pointer。
    </div>
  </Cursor>
  <p class="docs-demo__label">type=raindrop</p>
  <Cursor type="raindrop" forceAll={false}>
    <div style="padding:16px 20px;background:#fffdf7;border-radius:12px">蓝色雨滴光标</div>
  </Cursor>
{:else if slug === 'modal'}
  <p class="docs-demo__label">基础弹窗（variant=default，默认 footer）</p>
  <div class="docs-preview__row">
    <Button type="primary" onclick={() => (modalOpen = 'base')}>基础弹窗</Button>
    <Button onclick={() => (modalOpen = 'game')}>异形弹窗</Button>
  </div>
  <p class="docs-demo__label">自定义 footer / 关闭打字机 / 自定义遮罩</p>
  <div class="docs-preview__row">
    <Button onclick={() => (modalOpen = 'footer')}>自定义 footer</Button>
    <Button onclick={() => (modalOpen = 'notype')}>关闭打字机</Button>
    <Button onclick={() => (modalOpen = 'mask')}>浅色遮罩</Button>
  </div>
  <Modal
    open={modalOpen === 'base'}
    variant="default"
    title="博物馆捐赠"
    onClose={closeModal}
    onOk={closeModal}
  >
    是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的。
  </Modal>
  <Modal open={modalOpen === 'game'} variant="game" onClose={closeModal} onOk={closeModal}>
    钓到石头了！竟然连这种都能钓起来……
  </Modal>
  <Modal
    open={modalOpen === 'footer'}
    variant="default"
    title="确认操作"
    footer={modalFooter}
    onClose={closeModal}
  >
    确定要让这位居民搬走吗？这个操作不可撤销。
  </Modal>
  <Modal
    open={modalOpen === 'notype'}
    variant="default"
    title="天气预报"
    typewriter={false}
    onClose={closeModal}
    onOk={closeModal}
  >
    明天天气晴朗，气温 20-28°C，适合外出活动！
  </Modal>
  <Modal
    open={modalOpen === 'mask'}
    variant="default"
    title="浅色遮罩"
    maskStyle="background: rgba(0, 0, 0, 0.08)"
    onClose={closeModal}
    onOk={closeModal}
  >
    这是一个浅色遮罩的弹窗，遮罩几乎透明。
  </Modal>
{:else if slug === 'typewriter'}
  <p class="docs-demo__label">基础用法（逐字显示，无包裹元素）</p>
  <div style="font-size:16px;line-height:1.8">
    <Typewriter speed={60}>这段文字会逐字显示，且没有任何外层包裹元素。</Typewriter>
  </div>
  <p class="docs-demo__label">保留元素结构</p>
  <div style="font-size:15px;line-height:1.9">
    <Typewriter speed={25}>
      <p>段落里的 <strong>加粗</strong> 与 <em>斜体</em> 都会保留。</p>
    </Typewriter>
  </div>
{:else}
  <p class="docs-empty">该组件暂无实时预览。</p>
{/if}
