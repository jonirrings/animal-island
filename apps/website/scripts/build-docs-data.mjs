#!/usr/bin/env node
/**
 * 由契约生成组件文档站的数据。
 *
 * 输入：tools/contracts/generated/contracts.json（`pnpm contracts` 的产物）
 * 输出：apps/website/src/data/components.json
 *
 * 站点不手写 props 表、parts 表与裁决记录 —— 它们都来自契约，改契约后重跑
 * `pnpm contracts` 再跑本脚本即可，文档不会与实现漂移。
 *
 * 本脚本只补契约里没有的两类信息：
 *   1. 分组（side bar 的分类）与展示标题；
 *   2. 一句话说明（契约只记录决策，不写营销文案）。
 *
 * 输出必须是确定性的：不写时间戳、按固定顺序排序，`--check` 才能比对。
 */

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const siteRoot = join(here, '..');
const repoRoot = join(siteRoot, '..', '..');

const CONTRACTS = join(repoRoot, 'tools/contracts/generated/contracts.json');
const OUTPUT = join(siteRoot, 'src/data/components.json');

/** 侧边栏分组，顺序即展示顺序。 */
const CATEGORIES = [
  { key: 'basic', label: '基础', note: '无内部状态，纯 props 渲染' },
  { key: 'form', label: '表单', note: '数据录入与校验' },
  { key: 'feedback', label: '反馈', note: '浮层、状态与异步反馈' },
  { key: 'data', label: '数据展示', note: '容器、列表与排版' },
];

/**
 * 每个组件的分组与展示信息。
 *
 * `example: true` 表示文档站已有四框架的实时预览；没有的只渲染契约表。
 * 分组不放进契约：它是站点导航的组织方式，与组件语义无关，
 * 改分组不应该要求改 20 个契约文件。
 */
const META = {
  title: { category: 'basic', order: 0, title: 'Title 标题', desc: '带飘带、双层纸与折角便签三种形态的装饰标题。' },
  button: { category: 'basic', order: 1, title: 'Button 按钮', desc: '六种类型、三种尺寸，支持 danger / ghost / block / loading。' },
  divider: { category: 'basic', order: 2, title: 'Divider 分割线', desc: '六种装饰分隔线，含图标循环与海浪动画。' },
  tag: { category: 'basic', order: 3, title: 'Tag 标签', desc: '四种变体与 13 种配色，可关闭、可点击。' },
  cursor: { category: 'basic', order: 4, title: 'Cursor 光标', desc: '自定义光标外壳，图像走 CSS 变量，不依赖外部图片。' },
  scrollbar: { category: 'basic', order: 5, title: 'Scrollbar 滚动条', desc: '保留原生滚动行为，只替换轨道与滑块外观。' },
  background: { category: 'basic', order: 7, title: 'Background 背景', desc: '19 种手绘壁纸，场景图走变量而非打包图片。' },
  footer: { category: 'basic', order: 8, title: 'Footer 页脚', desc: '版权行，年份缺省取当前年。' },

  'back-top': { category: 'feedback', order: 4, title: 'BackTop 回到顶部', desc: '滚动超过阈值后浮出的火箭，点击平滑回顶。' },
  'code-block': { category: 'basic', order: 6, title: 'CodeBlock 代码块', desc: '自带语法着色与复制按钮，shell 与 JSX 两套规则。' },
  input: { category: 'form', order: 0, title: 'Input 输入框', desc: '受控 / 非受控、前缀后缀、可清除与校验状态。' },
  checkbox: { category: 'form', order: 2, title: 'Checkbox 多选框', desc: '一组选项共用一个值数组，支持选项级与组级禁用。' },
  radio: { category: 'form', order: 3, title: 'Radio 单选框', desc: '原生 radio group，方向键在组内移动并立即选中。' },
  switch: { category: 'form', order: 1, title: 'Switch 开关', desc: 'role=switch 的即时开关，支持 loading 与两侧文案。' },
  rate: { category: 'form', order: 4, title: 'Rate 评分', desc: '悬停预览、再次点击清空，键盘上下调分。' },

  modal: { category: 'feedback', order: 0, title: 'Modal 弹窗', desc: 'portal、焦点陷阱、Esc 与遮罩关闭、滚动锁。' },
  progress: { category: 'feedback', order: 1, title: 'Progress 进度条', desc: '场景图进度、波浪装饰与三种文字位置。' },
  skeleton: { category: 'feedback', order: 2, title: 'Skeleton 骨架屏', desc: '四种变体与三个预设，流光可关闭。' },
  'no-data': { category: 'feedback', order: 3, title: 'NoData 空状态', desc: '三级可见性、可选边框与操作区。' },

  card: { category: 'data', order: 0, title: 'Card 卡片', desc: '两种形态、13 种配色与点阵花纹。' },
  collapse: { category: 'data', order: 4, title: 'Collapse 折叠面板', desc: '受控 / 非受控展开，高度动画与键盘支持。' },
  tabs: { category: 'data', order: 5, title: 'Tabs 标签页', desc: 'roving tabindex、方向键与 Home / End 导航。' },
  avatar: { category: 'data', order: 1, title: 'Avatar 头像', desc: '图片 → 图标 → 文字三级回退，文字超宽自动缩放。' },
  'avatar-group': { category: 'data', order: 2, title: 'AvatarGroup 头像组', desc: '叠加展示，超出 maxCount 折叠为 +N。' },
  badge: { category: 'data', order: 3, title: 'Badge 徽标数', desc: '数字封顶、小圆点与独立使用。' },
  typewriter: { category: 'data', order: 6, title: 'Typewriter 打字机', desc: '逐字显示且零包裹元素。' },
};

/**
 * 每个组件的「使用示例」代码。
 *
 * 契约只记录 props 与 DOM，不携带用法代码；这段文案与 META 里的 title / desc
 * 同属站点展示信息。克制在「最短可运行」的范围：只演示核心 props，
 * 完整形态由上方实时预览负责。
 *
 * 刻意不写 import 语句：页面四框架共用同一份代码，写死某一个包名会误导另外三个。
 */
const USAGE = {
  avatar: `<Avatar>岛</Avatar>
<Avatar src="/photo.png" alt="岛屿风景" />
<Avatar size={64} shape="square">64</Avatar>`,
  'avatar-group': `<AvatarGroup maxCount={3} size="small">
  <Avatar>A</Avatar>
  <Avatar>B</Avatar>
  <Avatar>C</Avatar>
  <Avatar>D</Avatar>
</AvatarGroup>`,
  background: `<Background type="sprinkles" style={{ padding: 24 }}>
  内容渲染在图案之上
</Background>`,
  badge: `<Badge count={5}>
  <span>消息</span>
</Badge>
<Badge dot color="app-teal">
  <span>通知</span>
</Badge>
<Badge count={100} overflowCount={99} />`,
  button: `<Button type="primary">Primary</Button>
<Button type="dashed">Dashed</Button>
<Button type="primary" danger loading>
  删除
</Button>`,
  card: `<Card color="app-teal">纯色卡片</Card>
<Card pattern="app-pink" hoverable>
  带花纹、可悬停
</Card>`,
  collapse: `<Collapse question="什么是 Animal Island？" answer="一套手绘风格的四框架组件库。" />
<Collapse question="默认展开" answer="这条默认是展开的。" defaultExpanded />`,
  cursor: `<Cursor type="raindrop">
  <div>这片区域的指针会变成雨滴</div>
</Cursor>`,
  divider: `<Divider />
<Divider type="wave-yellow" />
<Divider icon={<StarIcon />} iconGap={16} />`,
  footer: `<Footer />
<Footer text="保留所有权利。" year={2024} />`,
  'back-top': `<BackTop
  visibilityHeight={400}
  duration={300}
/>`,
  'code-block': `<CodeBlock code="<Button type=\"primary\">Hi</Button>" />`,
  checkbox: `<Checkbox
  defaultValue={['a']}
  options={[
    { label: '选项一', value: 'a' },
    { label: '选项二', value: 'b' },
  ]}
/>`,
  radio: `<Radio
  defaultValue="a"
  options={[
    { label: '选项一', value: 'a' },
    { label: '选项二', value: 'b' },
  ]}
/>`,
  switch: `<Switch defaultChecked />`,
  rate: `<Rate defaultValue={3} />`,
  input: `<Input placeholder="搜索" allowClear />
<Input prefix={<SearchIcon />} status="error" />
<Input size="large" shadow />`,
  modal: `<Modal open={open} title="确认操作" onClose={close} onOk={close}>
  确定要让这位居民搬走吗？
</Modal>`,
  'no-data': `<NoData />
<NoData
  variant="search"
  description="试试其他关键词。"
  extra={<Button>清除搜索</Button>}
/>`,
  progress: `<Progress percent={40} />
<Progress percent={70} variant="starry-camp" />
<Progress percent={60} infoFormat={(p) => \`\${p / 10} / 10\`} />`,
  scrollbar: `<Scrollbar height={220} showTrack>
  {items.map((item) => (
    <div key={item}>{item}</div>
  ))}
</Scrollbar>`,
  skeleton: `<Skeleton width="200px" />
<Skeleton variant="paragraph" rows={4} />
<SkeletonAvatar />`,
  tabs: `<Tabs
  ariaLabel="示例标签页"
  items={[
    { key: 'overview', label: '概览', children: '概览内容' },
    { key: 'usage', label: '用法', children: '用法内容' },
  ]}
/>`,
  tag: `<Tag>Soft</Tag>
<Tag variant="solid" color="app-pink">Pink</Tag>
<Tag closable onClose={remove}>可关闭</Tag>`,
  title: `<Title>飘带标题</Title>
<Title variant="layer" color="app-yellow">双层纸</Title>
<Title variant="tab" size="large">折角便签</Title>`,
  typewriter: `<Typewriter speed={60}>这段文字会逐字显示。</Typewriter>`,
};

const missingUsage = Object.keys(META).filter((slug) => !USAGE[slug]);
if (missingUsage.length > 0) {
  console.error(`[docs-data] 以下组件缺少使用示例代码：${missingUsage.join(', ')}`);
  process.exit(1);
}

/** `no-data` → `NoData`，与四框架的导出名一致。 */
const toComponentName = (slug) =>
  slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

/** 文档站有实时预览的组件。新增一个示例时把它加进来。 */
const WITH_EXAMPLE = new Set([
  'title',
  'button',
  'divider',
  'tag',
  'scrollbar',
  'background',
  'footer',
  'back-top',
  'code-block',
  'input',
  'checkbox',
  'radio',
  'switch',
  'rate',
  'modal',
  'progress',
  'skeleton',
  'no-data',
  'card',
  'collapse',
  'tabs',
  'avatar',
  'avatar-group',
  'badge',
  'cursor',
  'typewriter',
]);

const whitelist = JSON.parse(await readFile(CONTRACTS, 'utf8'));
const contracts = whitelist.components;

const missing = Object.keys(contracts).filter((slug) => !META[slug]);
if (missing.length > 0) {
  console.error(
    `[docs-data] 以下组件缺少分组与说明，请补 META：${missing.join(', ')}\n` +
      '新增组件时同步更新本脚本与 tests/specs 的侧边栏分组。',
  );
  process.exit(1);
}

const orphan = Object.keys(META).filter((slug) => !contracts[slug]);
if (orphan.length > 0) {
  console.error(`[docs-data] META 里有契约不存在的组件：${orphan.join(', ')}`);
  process.exit(1);
}

const components = Object.keys(contracts)
  .sort()
  .map((slug) => {
    const contract = contracts[slug];
    const meta = META[slug];
    return {
      slug,
      name: toComponentName(slug),
      title: meta.title,
      desc: meta.desc,
      category: meta.category,
      level: contract.level,
      props: contract.props,
      parts: contract.parts,
      state: contract.state,
      messages: contract.messages,
      keyboard: contract.keyboard,
      structure: contract.structure,
      decisions: contract.decisions,
      usage: USAGE[slug],
      hasExample: WITH_EXAMPLE.has(slug),
    };
  });

/**
 * 组内按 demo 的语义次序排列（`order`），而不是 slug 字母序。
 *
 * 字母序会让「基础」以 BackTop、Background 开头、「表单」以 Checkbox 开头，
 * 读起来没有主次；参考站点是按「先常用、后补充」手工排的，这里沿用同一套序号。
 */
const categories = CATEGORIES.map((category) => ({
  ...category,
  components: components
    .filter((item) => item.category === category.key)
    .sort((a, b) => META[a.slug].order - META[b.slug].order)
    .map((item) => item.slug),
}));

// 次序漏填或重号会让排序结果依赖 sort 的稳定性，直接报错而不是静默排出个怪顺序。
for (const category of categories) {
  const orders = category.components.map((slug) => META[slug].order);
  const expected = orders.map((_, index) => index);
  if (orders.join(',') !== expected.join(',')) {
    console.error(
      `[docs-data] 分组「${category.label}」的 order 不是 0..${orders.length - 1} 的连续整数：${orders.join(', ')}`,
    );
    process.exit(1);
  }
}

const emptyCategories = categories.filter((category) => category.components.length === 0);
if (emptyCategories.length > 0) {
  console.error(
    `[docs-data] 以下分组没有组件，导航会空一块：${emptyCategories.map((c) => c.key).join(', ')}`,
  );
  process.exit(1);
}

const content = `${JSON.stringify({ categories, components }, null, 2)}\n`;

if (process.argv.includes('--check')) {
  let actual = null;
  try {
    actual = await readFile(OUTPUT, 'utf8');
  } catch {
    actual = null;
  }
  if (actual !== content) {
    console.error('[docs-data] src/data/components.json 与契约不同步，运行 pnpm build:icons 前的 docs-data 步骤。');
    process.exit(1);
  }
  console.log(`[docs-data] 已同步（${components.length} 个组件）`);
} else {
  await writeFile(OUTPUT, content, 'utf8');
  console.log(`[docs-data] 已写入 ${components.length} 个组件、${categories.length} 个分组`);
}
