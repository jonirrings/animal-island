/**
 * 「使用示例」的 Svelte 版本。
 *
 * Svelte 5 用 runes（$state）与 snippet。node 类 prop（icon / answer / prefix /
 * footer）在这里是 Snippet：先声明 `{#snippet name()}`，再把 name 传给对应 prop。
 * 事件是 `onchange` / `onclose` 这样的属性写法。
 */

export const svelte = {
  title: `<script lang="ts">
  import { Title } from '@animal-island/svelte';
</script>

<Title>飘带标题</Title>
<Title size="small">小标题</Title>
<Title size="large" color="app-pink">大号粉色</Title>
<Title color="purple">紫色标题</Title>
<Title variant="layer" color="app-yellow">双层纸</Title>
<Title variant="tab" color="lime-green">折角便签</Title>`,

  button: `<script lang="ts">
  import { Button } from '@animal-island/svelte';
  import { SearchIcon } from '@animal-island/svelte-icons';
</script>

{#snippet searchIcon()}
  <SearchIcon size={16} />
{/snippet}

<!-- 类型 -->
<Button type="primary">Primary</Button>
<Button>Default</Button>
<Button type="dashed">Dashed</Button>
<Button type="text">Text</Button>
<Button type="link">Link</Button>

<!-- 状态 -->
<Button type="primary" danger>Danger</Button>
<Button type="primary" ghost>Ghost</Button>
<Button type="primary" loading>Loading</Button>
<Button disabled>Disabled</Button>

<!-- 尺寸与块级 -->
<Button type="primary" size="large">Large</Button>
<Button type="primary" size="small">Small</Button>
<Button type="primary" block>Block</Button>

<!-- 图标 -->
<Button type="primary" icon={searchIcon}>搜索</Button>`,

  divider: `<script lang="ts">
  import { Divider } from '@animal-island/svelte';
  import { FishIcon, StarIcon } from '@animal-island/svelte-icons';
</script>

{#snippet fish()}
  <FishIcon size={24} />
{/snippet}

{#snippet star()}
  <StarIcon size={24} />
{/snippet}

<Divider type="dashed-brown" />
<Divider type="thin" />
<Divider type="hairline" />
<Divider type="wave-yellow" />
<Divider type="squiggle" />
<Divider type="ocean-wave" />

<!-- 单图标相连：图标 + 居中短连接线循环铺满 -->
<Divider icon={fish} />
<Divider icon={star} iconGap={16} />`,

  tag: `<script lang="ts">
  import { Tag, type TagColor } from '@animal-island/svelte';

  let items = $state<{ name: string; color: TagColor }[]>([
    { name: 'Apple', color: 'app-pink' },
    { name: 'Blueberry', color: 'app-blue' },
  ]);

  function remove(name: string) {
    items = items.filter((item) => item.name !== name);
  }
</script>

<div style="display: flex; gap: 8px; flex-wrap: wrap">
  <!-- 颜色 -->
  <Tag>default</Tag>
  <Tag color="app-pink">app-pink</Tag>
  <Tag color="app-blue">app-blue</Tag>
  <Tag color="app-teal">app-teal</Tag>

  <!-- 变体 -->
  <Tag variant="outlined" color="purple">outlined</Tag>
  <Tag variant="dashed" color="app-orange">dashed</Tag>
  <Tag variant="soft" color="app-teal">soft</Tag>

  <!-- 尺寸 -->
  <Tag size="small">small</Tag>
  <Tag size="medium">medium</Tag>
  <Tag size="large">large</Tag>

  <!-- 可关闭 -->
  {#each items as item (item.name)}
    <Tag color={item.color} closable onClose={() => remove(item.name)}>
      {item.name}
    </Tag>
  {/each}

  <!-- 可点击与禁用 -->
  <Tag color="app-blue" onClick={() => console.log('clicked')}>可点击</Tag>
  <Tag disabled>disabled</Tag>
</div>`,

  cursor: `<script lang="ts">
  import { Cursor } from '@animal-island/svelte';
</script>

<!-- 默认：手指箭头，forceAll 默认 true，覆盖所有后代 -->
<Cursor>
  <div>鼠标移入此区域将显示自定义光标</div>
</Cursor>

<!-- type="raindrop"：雨滴光标 -->
<Cursor type="raindrop">
  <div>鼠标移入此区域将显示雨滴光标</div>
</Cursor>

<!-- forceAll={false}：保留交互语义 -->
<Cursor forceAll={false}>
  <a href="/">链接保留 pointer</a>
  <button>按钮保留 pointer</button>
  <input type="text" placeholder="输入框保留 text" />
</Cursor>`,

  scrollbar: `<script lang="ts">
  import { Scrollbar } from '@animal-island/svelte';

  const items = Array.from({ length: 24 }, (_, index) => \`第 \${index + 1} 行\`);
</script>

<!-- 纵向滚动 -->
<Scrollbar height={220}>
  {#each items as item (item)}
    <div>{item}</div>
  {/each}
</Scrollbar>

<!-- 显示轨道 -->
<Scrollbar height={150} showTrack>
  {#each items as item (item)}
    <div>{item}</div>
  {/each}
</Scrollbar>

<!-- 自定义滑块 -->
<Scrollbar height={150} thumbColor="var(--animal-primary-color)" thumbSize={10}>
  {#each items as item (item)}
    <div>{item}</div>
  {/each}
</Scrollbar>`,

  'code-block': `<script lang="ts">
  import { CodeBlock } from '@animal-island/svelte';

  const code = "export const greeting = 'hello, island';";
</script>

<!-- 默认带复制按钮 -->
<CodeBlock {code} />

<!-- 关闭复制按钮 -->
<CodeBlock {code} copyable={false} />`,

  background: `<script lang="ts">
  import { Background } from '@animal-island/svelte';
</script>

<!-- 奶油色波点壁纸（默认） -->
<Background style="height: 200px" />

<!-- 网格、深绿波点、彩色针糖 -->
<Background type="grid" style="height: 200px" />
<Background type="dots-dark-green" style="height: 200px" />
<Background type="sprinkles" style="height: 200px" />

<!-- 场景背景图（cover 铺满，图片走 CSS 变量） -->
<Background type="sweet-corner" style="height: 200px" />
<Background type="coffee-break" style="height: 200px" />

<!-- 作为内容区块的背景容器 -->
<Background type="sprinkles" style="min-height: 200px; padding: 24px">
  <p>内容渲染在图案背景之上</p>
</Background>`,

  footer: `<script lang="ts">
  import { Footer } from '@animal-island/svelte';
</script>

<!-- © 2026 All Rights Reserved. -->
<Footer />

<!-- 自定义文案 -->
<Footer text="Acme Ltd." />

<!-- 自定义年份 -->
<Footer text="Acme" year={2020} />`,

  'back-top': `<script lang="ts">
  import { BackTop } from '@animal-island/svelte';

  let box: HTMLDivElement;
</script>

<div bind:this={box} style="height: 320px; overflow: auto">
  <div style="height: 1200px">向下滚动 400px 后右下角出现火箭</div>

  <!-- 页面级：监听 window 滚动 -->
  <BackTop visibilityHeight={400} />

  <!-- 自定义动画时长 -->
  <BackTop duration={800} />

  <!-- 容器内滚动：传一个返回滚动容器的函数 -->
  <BackTop target={() => box} visibilityHeight={200} />
</div>`,

  input: `<script lang="ts">
  import { Input } from '@animal-island/svelte';
  import { LocationIcon } from '@animal-island/svelte-icons';

  let value = $state('');
</script>

{#snippet location()}
  <LocationIcon size={20} />
{/snippet}

{#snippet enter()}
  ⏎
{/snippet}

<!-- 基础 -->
<Input placeholder="Basic input" />

<!-- 受控 + 清除按钮 -->
<Input
  placeholder="With clear"
  allowClear
  {value}
  onChange={(next) => (value = next)}
/>

<!-- 前后缀 -->
<Input placeholder="Prefix" prefix={location} />
<Input placeholder="Suffix" suffix={enter} />

<!-- 尺寸 -->
<Input placeholder="Small" size="small" />
<Input placeholder="Large" size="large" />

<!-- 校验状态 -->
<Input placeholder="Error" status="error" />
<Input placeholder="Warning" status="warning" />

<!-- 阴影 -->
<Input placeholder="With shadow" shadow />`,

  switch: `<script lang="ts">
  import { Switch } from '@animal-island/svelte';

  let checked = $state(false);
</script>

<!-- 受控模式 -->
<Switch {checked} onChange={(next) => (checked = next)} />

<!-- 自定义两侧文案 -->
<Switch defaultChecked checkedChildren="开" unCheckedChildren="关" />

<!-- 小尺寸与加载态 -->
<Switch size="small" defaultChecked />
<Switch defaultChecked loading />`,

  checkbox: `<script lang="ts">
  import { Checkbox } from '@animal-island/svelte';

  const options = [
    { label: '海滩', value: 'beach' },
    { label: '森林', value: 'forest' },
    { label: '花园', value: 'garden' },
  ];

  let values = $state<(string | number)[]>(['beach']);
</script>

<!-- 非受控 -->
<Checkbox {options} defaultValue={['beach']} />

<!-- 受控 -->
<Checkbox {options} value={values} onChange={(next) => (values = next)} />

<!-- 垂直排列 -->
<Checkbox {options} direction="vertical" />

<!-- 整体禁用 -->
<Checkbox {options} disabled />`,

  radio: `<script lang="ts">
  import { Radio } from '@animal-island/svelte';

  const options = [
    { label: '春天', value: 'spring' },
    { label: '夏天', value: 'summer' },
    { label: '秋天', value: 'autumn' },
    { label: '冬天', value: 'winter' },
  ];

  let value = $state<string | number>('spring');
</script>

<!-- 非受控 -->
<Radio {options} defaultValue="spring" />

<!-- 受控 -->
<Radio {options} {value} onChange={(next) => (value = next)} />

<!-- 垂直排列 -->
<Radio {options} direction="vertical" />`,

  rate: `<script lang="ts">
  import { Rate } from '@animal-island/svelte';

  let score = $state(3);
</script>

<!-- 受控 -->
<Rate value={score} onChange={(next) => (score = next)} />

<!-- 非受控 + 尺寸 -->
<Rate defaultValue={4} size="large" />

<!-- 自定义星星数量 -->
<Rate count={10} defaultValue={7} />

<!-- 只读展示 -->
<Rate defaultValue={5} readonly size="small" />`,

  avatar: `<script lang="ts">
  import { Avatar } from '@animal-island/svelte';
  import { UserIcon } from '@animal-island/svelte-icons';
</script>

{#snippet user()}
  <UserIcon />
{/snippet}

<!-- 文字头像 -->
<Avatar>岛</Avatar>

<!-- 图标头像 -->
<Avatar icon={user} />

<!-- 图片头像，加载失败会回退到图标 -->
<Avatar src="/photo.png" alt="岛屿风景" />

<!-- 尺寸与形状 -->
<Avatar size={64}>64</Avatar>
<Avatar shape="square">方</Avatar>`,

  'avatar-group': `<script lang="ts">
  import { Avatar, AvatarGroup } from '@animal-island/svelte';
</script>

<!-- Svelte 版用 items 传 snippet 数组，而不是子元素 -->
{#snippet a()}<Avatar src="/a.png" alt="A" />{/snippet}
{#snippet b()}<Avatar src="/b.png" alt="B" />{/snippet}
{#snippet c()}<Avatar>C</Avatar>{/snippet}
{#snippet d()}<Avatar>D</Avatar>{/snippet}
{#snippet e()}<Avatar>E</Avatar>{/snippet}

<AvatarGroup maxCount={3} items={[a, b, c, d, e]} />`,

  badge: `<script lang="ts">
  import { Avatar, Badge } from '@animal-island/svelte';
  import { BellIcon } from '@animal-island/svelte-icons';
</script>

<div style="display: flex; gap: 28px; align-items: center">
  <!-- 包裹图标 / 头像 -->
  <Badge count={5}>
    <Avatar shape="square" size="large">
      <BellIcon size={24} />
    </Avatar>
  </Badge>

  <!-- 0 默认隐藏，showZero 强制展示 -->
  <Badge count={0} showZero>
    <Avatar shape="square" size="large">零</Avatar>
  </Badge>

  <!-- 封顶数字：100 → 「99+」 -->
  <Badge count={100} overflowCount={99}>
    <Avatar shape="square" size="large">100</Avatar>
  </Badge>

  <!-- 小红点 -->
  <Badge dot>
    <Avatar shape="square" size="large">
      <BellIcon size={24} />
    </Avatar>
  </Badge>

  <!-- 独立使用：不包裹任何元素 -->
  <Badge count={25} color="app-teal" />

  <!-- 尺寸 -->
  <Badge count={5} size="small" color="app-blue">
    <Avatar shape="square" size="large">S</Avatar>
  </Badge>
</div>`,

  card: `<script lang="ts">
  import { Card } from '@animal-island/svelte';
</script>

<!-- 基础卡片 -->
<Card style="width: 260px">基础卡片</Card>

<!-- 虚线卡片 -->
<Card type="dashed" style="width: 260px">虚线卡片</Card>

<!-- 颜色变体 -->
<Card color="app-blue">蓝色卡片</Card>
<Card color="warm-peach-pink">暖桃粉卡片</Card>

<!-- 花纹 -->
<Card pattern="default">默认花纹卡片</Card>

<!-- hover 需要显式开启 -->
<Card hoverable style="width: 260px">鼠标移上来看看</Card>`,

  collapse: `<script lang="ts">
  import { Collapse } from '@animal-island/svelte';
</script>

{#snippet answer()}
  <p>回答内容</p>
{/snippet}

{#snippet disabledAnswer()}
  <p>答案</p>
{/snippet}

<!-- 基础用法 -->
<Collapse question="问题" {answer} />

<!-- 默认展开 -->
<Collapse question="默认展开" answer={disabledAnswer} defaultExpanded />

<!-- 禁用状态 -->
<Collapse question="禁用" answer={disabledAnswer} disabled />`,

  tabs: `<script lang="ts">
  import { Tabs } from '@animal-island/svelte';

  const items = [
    { key: 'tab1', label: '标签一', children: '内容一' },
    { key: 'tab2', label: '标签二', children: '内容二' },
    { key: 'tab3', label: '标签三', children: '内容三' },
  ];

  let activeKey = $state('tab1');
</script>

<!-- 非受控模式 -->
<Tabs {items} defaultActiveKey="tab1" ariaLabel="示例标签页" />

<!-- 受控模式 -->
<Tabs {items} {activeKey} ariaLabel="受控标签页" onChange={(key) => (activeKey = key)} />`,

  typewriter: `<script lang="ts">
  import { Typewriter } from '@animal-island/svelte';

  let trigger = $state(0);
</script>

<Typewriter {trigger}>你好，欢迎来到动物岛！</Typewriter>

<!-- 支持多行与内联样式 -->
<Typewriter speed={40} {trigger}>
  <div>第一行</div>
  <div style="color: orange">第二行</div>
</Typewriter>

<button onclick={() => trigger++}>重新播放</button>`,

  modal: `<script lang="ts">
  import { Button, Modal } from '@animal-island/svelte';

  let open = $state(false);
  const close = () => (open = false);
</script>

{#snippet customFooter()}
  <Button>自定义按钮</Button>
{/snippet}

<Button type="primary" onclick={() => (open = true)}>打开 Modal</Button>

<!-- 默认是手绘异形外观（variant="game"） -->
<Modal {open} onClose={close} onOk={close}>
  Modal 内容
</Modal>

<!-- 常规矩形外观 -->
<Modal variant="default" {open} onClose={close}>常规弹窗</Modal>

<!-- 带标题 -->
<Modal {open} title="标题" onClose={close}>内容</Modal>

<!-- 自定义 Footer -->
<Modal {open} title="确认" footer={customFooter} onClose={close}>内容</Modal>

<!-- 无 Footer -->
<Modal {open} footer={null} onClose={close}>无底部按钮</Modal>

<!-- 关闭打字机效果 -->
<Modal {open} typewriter={false} onClose={close}>直接显示全部内容</Modal>

<!-- 自定义遮罩样式 -->
<Modal {open} maskStyle="background: rgba(0, 0, 0, 0.08)" onClose={close}>浅色遮罩</Modal>`,

  loading: `<script lang="ts">
  import { Loading } from '@animal-island/svelte';

  let loading = $state(true);
</script>

<!-- 全屏落雪：加载结束把 active 置 false，按 fadeDuration 淡出 -->
<Loading active={loading} tip="正在收拾小岛…" />

<!-- 帆船 + 圆形扩散：内容已在下面铺好，靠扩散揭开 -->
<Loading type="circle" active={loading} />

<!-- 延迟显示，避免加载过快时闪一下 -->
<Loading active={loading} delay={200} fadeDuration={0.4} />`,

  countdown: `<script lang="ts">
  import { Countdown } from '@animal-island/svelte';

  const deadline = Date.now() + 1000 * 60 * 5;
</script>

<!-- 默认 HH:mm:ss -->
<Countdown value={deadline} />

<!-- 带说明与尺寸 -->
<Countdown value={deadline} prefix="限时" size="large" />

<!-- 支持天与任意字面量 -->
<Countdown value={deadline} format="DD 天 HH:mm:ss" />

<!-- 60 秒转橙、10 秒转红；最后 10 秒抖动 -->
<Countdown value={deadline} reminder shake bordered />

<!-- 自定义提醒规则：数组完全替换默认 -->
<Countdown value={deadline} reminder={[{ seconds: 20, color: '#b77dee' }]} />`,

  'count-up': `<script lang="ts">
  import { CountUp } from '@animal-island/svelte';
</script>

<!-- 0 → 1280，2 秒缓动 -->
<CountUp end={1280} isCounting />

<!-- 千分位与小数位 -->
<CountUp end={1234.5} decimalPlaces={1} thousandsSeparator="," isCounting />

<!-- 前后缀与外观 -->
<CountUp end={860} prefix="¥" suffix="元" variant="island" bordered isCounting />

<!-- 结束后庆祝，并带一张贴纸 -->
<CountUp end={9999} celebrate={{ text: '新纪录！' }} isCounting />

<!-- 带参数的 snippet：拿到 value 与 reset，完全接管数字 -->
{#snippet score({ value, reset })}
  <button type="button" onclick={() => reset()}>{Math.round(value)} 分</button>
{/snippet}
<CountUp end={42} isCounting children={score} />`,

  progress: `<script lang="ts">
  import { Progress } from '@animal-island/svelte';
</script>

<!-- 基础 -->
<Progress percent={45} />

<!-- 尺寸 -->
<Progress percent={50} size="small" />
<Progress percent={50} size="large" />

<!-- 场景图填充（传 variant 时生效；不传为纯色） -->
<Progress percent={50} variant="forest-grove" />

<!-- 自定义文案，例如 5/10 任务 -->
<Progress percent={50} infoFormat={(percent) => \`\${Math.round(percent / 10)}/10\`} />

<!-- 预设配色：yellow / green / brown / pink，默认 mint -->
<Progress percent={70} tone="yellow" />
<Progress percent={70} tone="green" />
<Progress percent={70} tone="brown" />
<Progress percent={70} tone="pink" />

<!-- 自定义颜色 + 海浪；完成时保持原色 -->
<Progress percent={45} color="#82d5bb" wave ariaLabel="薄荷色海浪进度" />

<!-- animated={false} 让海浪静止（0% / 100% 本就会自动静止） -->
<Progress percent={45} wave animated={false} ariaLabel="静态海浪进度" />

<!-- 关闭填充动画 / 隐藏文字 -->
<Progress percent={60} duration={0} />
<Progress percent={75} showInfo={false} />`,

  skeleton: `<script lang="ts">
  import { Skeleton } from '@animal-island/svelte';
</script>

<!-- 文字骨架 -->
<Skeleton variant="text" width="100%" />

<!-- 圆形骨架 -->
<Skeleton variant="circle" widthValue={56} />

<!-- 矩形骨架 -->
<Skeleton variant="rect" widthValue={200} heightValue={120} />

<!-- 段落骨架 -->
<Skeleton variant="paragraph" rows={4} />

<!-- 关闭流光 -->
<Skeleton variant="text" active={false} width="60%" />`,

  'no-data': `<script lang="ts">
  import { Button, NoData } from '@animal-island/svelte';
</script>

{#snippet clearSearch()}
  <Button>清除搜索</Button>
{/snippet}

<!-- 基础 -->
<NoData />

<!-- 搜索场景：自定义文案与操作区 -->
<NoData variant="search" description="试试其他名称，或清除条件查看全部岛屿。" extra={clearSearch} />

<!-- 大尺寸 + 边框 -->
<NoData size="large" bordered description="大号带边框" />`,

  time: `<script lang="ts">
  import { Time } from '@animal-island/svelte';
</script>

<Time />
<Time variant="game" />
<Time locale="zh-cn" />
<Time weekdayFormat="ddd" dateFormat="YYYY/MM/DD" />`,

  pagination: `<script lang="ts">
  import { Pagination } from '@animal-island/svelte';

  let page = $state(1);
  let pageSize = $state(10);
</script>

<!-- 非受控 -->
<Pagination total={85} defaultCurrent={4} />

<!-- 总条数 + 每页条数切换 -->
<Pagination total={85} defaultCurrent={3} showTotal showSizeChanger pageSizeOptions={[10, 20, 50]} />

<!-- 受控 + 快速跳转 -->
<Pagination
  total={500}
  current={page}
  {pageSize}
  showTotal
  showQuickJumper
  onChange={(next, size) => {
    page = next;
    pageSize = size;
  }}
/>

<!-- 禁用 -->
<Pagination total={85} defaultCurrent={4} disabled />`,

  carousel: `<script lang="ts">
  import { Carousel } from '@animal-island/svelte';

  const items = ['第一张', '第二张', '第三张'];
</script>

<!-- 自动播放，悬停暂停 -->
<Carousel {items} autoplay interval={3000} />

<!-- 不循环、隐藏箭头 -->
<Carousel {items} loop={false} showArrows={false} />`,

  table: `<script lang="ts">
  import { Button, Table } from '@animal-island/svelte';

  const columns = [
    { title: '岛民', dataIndex: 'name', width: 120 },
    { title: '年龄', dataIndex: 'age', width: 80, align: 'center' },
    { title: '岛屿', dataIndex: 'island' },
    { title: '爱好', dataIndex: 'hobby' },
  ];

  const data = [
    { key: '1', name: 'Mochi', age: 26, island: '彩虹岛', hobby: '音乐' },
    { key: '2', name: 'Pudding', age: 24, island: '彩虹岛', hobby: '运动' },
    { key: '3', name: 'Cream', age: 28, island: '好评岛', hobby: '唱歌' },
  ];

  let loading = $state(false);
  const simulateLoading = () => {
    loading = true;
    setTimeout(() => (loading = false), 2000);
  };
</script>

<Button onclick={simulateLoading}>模拟加载</Button>

<!-- 斑马纹 + 加载态 -->
<Table {columns} {loading} dataSource={data} />

<!-- 客户端分页 -->
<Table
  {columns}
  dataSource={data}
  pagination={{ defaultPageSize: 3, showTotal: true, showSizeChanger: true }}
/>`,

  image: `<script lang="ts">
  import { Image } from '@animal-island/svelte';
</script>

<!-- 点击预览 -->
<Image src="/photo.png" alt="点击预览" width={330} height={200} preview />

<!-- 三种相框 -->
<Image src="/photo.png" alt="默认" width={330} height={200} variant="default" />
<Image src="/photo.png" alt="边框" width={330} height={200} variant="bordered" />
<Image src="/photo.png" alt="邮票" width={210} height={154} variant="stamp" stampYear="2026" />

<!-- 底色与懒加载 -->
<Image src="/photo.png" alt="蓝色相框" width={300} height={200} color="app-blue" lazy />

<!-- 加载失败 -->
<Image src="/missing.png" alt="加载失败" width={210} height={210} />`,

  tooltip: `<script lang="ts">
  import { Tooltip } from '@animal-island/svelte';
</script>

<!-- 基础：悬停显示 -->
<Tooltip title="这颗星球上最会吃的岛民">
  <span>悬停看看</span>
</Tooltip>

<!-- 方位 -->
<Tooltip title="底部提示" placement="bottom">
  <span>bottom</span>
</Tooltip>
<Tooltip title="右上方提示" placement="right-start">
  <span>right-start</span>
</Tooltip>

<!-- 点击触发 -->
<Tooltip title="点一下固定住" trigger="click">
  <span>click</span>
</Tooltip>

<!-- island 变体 -->
<Tooltip title="海风把消息吹来了" variant="island">
  <span>island</span>
</Tooltip>`,

  drawer: `<script lang="ts">
  import { Button, Drawer } from '@animal-island/svelte';

  let open = $state(false);
</script>

<Button type="primary" onclick={() => (open = true)}>打开抽屉</Button>

<Drawer
  {open}
  title="岛屿档案"
  placement="right"
  width={378}
  footer="知道了"
  onClose={() => (open = false)}
>
  <p>抽屉从右侧滑入，页面主体同时缩小，形成景深。</p>
</Drawer>`,

  select: `<script lang="ts">
  import { Select } from '@animal-island/svelte';

  const options = [
    { key: 'island', label: '彩虹岛' },
    { key: 'museum', label: '博物馆岛' },
    { key: 'music', label: '音乐岛' },
  ];

  let value = $state('museum');
</script>

<!-- 非受控 + 搜索 -->
<Select {options} placeholder="选一座岛" showSearch />

<!-- 可清空 -->
<Select {options} defaultValue="museum" allowClear />

<!-- 受控 -->
<Select {options} {value} onChange={(key) => (value = key)} />

<!-- game 变体 -->
<Select {options} variant="game" defaultValue="music" />

<!-- 禁用 -->
<Select {options} disabled placeholder="不可选" />`,

  'time-picker': `<script lang="ts">
  import { TimePicker } from '@animal-island/svelte';

  let time = $state('09:30:00');
</script>

<!-- 非受控 -->
<TimePicker defaultValue="09:30:00" />

<!-- 只有时 / 分两列 -->
<TimePicker format="HH:mm" placeholder="选个时刻" />

<!-- 受控 -->
<TimePicker value={time} onChange={(next) => (time = next ?? '')} />

<!-- 步进 + 可清空 -->
<TimePicker hourStep={6} minuteStep={15} allowClear defaultValue="12:00:00" />

<!-- 禁用 -->
<TimePicker disabled placeholder="不可选" />`,

  notification: `<script lang="ts">
  import { Notification } from '@animal-island/svelte';

  const ok = () => Notification.success({ message: '保存成功' });
  const fail = () =>
    Notification.error({
      message: '上传失败',
      description: '网络中断，请稍后重试。',
      duration: 0,
    });
  const corner = () => Notification.warning({ message: '库存不足', position: 'bottomRight' });
</script>

<button type="button" onclick={ok}>成功</button>
<button type="button" onclick={fail}>失败（不自动关闭）</button>
<button type="button" onclick={corner}>右下角</button>
<button type="button" onclick={() => Notification.destroy()}>清空</button>`,

  'date-picker': `<script lang="ts">
  import { DatePicker, type DatePickerValue } from '@animal-island/svelte';

  let date = $state<DatePickerValue>('2026-06-15');
</script>

<DatePicker bind:value={date} />
<DatePicker range defaultValue={['2026-06-10', '2026-06-20']} />
<DatePicker picker="month" defaultValue="2026-06" />
<DatePicker allowClear defaultValue="2026-06-15" />
<DatePicker disabled placeholder="不可选" />`,

  calendar: `<script lang="ts">
  import { Calendar, type CalendarEvent } from '@animal-island/svelte';

  const events: CalendarEvent[] = [
    { title: '早市', start: '2026-06-03' },
    { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
  ];
</script>

<Calendar
  defaultValue="2026-06-15"
  {events}
  draggableEvents
  onEventCreate={(start, end) => console.log(start, end)}
  onChange={(date) => console.log(date)}
/>`,

  upload: `<script lang="ts">
  import { Upload } from '@animal-island/svelte';
</script>

<Upload action="/api/upload" onChange={(info) => console.log(info.fileList)} />
<Upload drag multiple maxCount={3} tip="最多 3 个文件" />
<Upload listType="picture-card" accept="image/*" />`,
  form: `<script lang="ts">
  import { Button, Form, FormItem, Input } from '@animal-island/svelte';
</script>

<Form
  requiredMark
  labelCol={{ span: 6 }}
  wrapperCol={{ span: 14 }}
  onFinish={(values) => console.log(values)}
>
  <!-- snippet 的形参就是字段对象 -->
  <FormItem name="username" label="用户名" rules={[{ required: true }]}>
    {#snippet children(field)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        status={field.status === 'error' ? 'error' : undefined}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>

  <FormItem
    name="age"
    label="年龄"
    rules={[{ type: 'number', min: 18, message: '需年满 18 岁' }]}
  >
    {#snippet children(field)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        status={field.status === 'error' ? 'error' : undefined}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>

  <FormItem wrapperCol={{ offset: 6, span: 14 }}>
    <Button type="primary" htmlType="submit">提交</Button>
  </FormItem>
</Form>`,
  chart: `<script lang="ts">
  import { Chart } from '@animal-island/svelte';

  const months = ['一月', '二月', '三月', '四月'];
</script>

<!-- 柱状图：分类 + 单系列 -->
<Chart
  series={[{ name: '访问量', data: [120, 200, 150, 280] }]}
  categories={months}
  title="月度访问"
/>

<!-- 折线 + 多系列：悬停按分类聚合 -->
<Chart
  type="line"
  series={[
    { name: '访问量', data: [120, 200, 150, 280] },
    { name: '下单量', data: [40, 90, 70, 130] },
  ]}
  categories={months}
/>

<!-- 饼图：图例按数据项 -->
<Chart
  type="pie"
  series={[
    {
      name: '占比',
      data: [
        { name: '苹果', value: 38 },
        { name: '梨', value: 24 },
        { name: '桃', value: 38 },
      ],
    },
  ]}
/>`,
};
