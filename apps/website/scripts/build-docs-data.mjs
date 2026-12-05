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

import { USAGE as USAGE_BY_FRAMEWORK, checkUsageParity } from './usage/index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const siteRoot = join(here, '..');
const repoRoot = join(siteRoot, '..', '..');

const CONTRACTS = join(repoRoot, 'tools/contracts/generated/contracts.json');
const OUTPUT = join(siteRoot, 'src/data/components.json');

/**
 * 侧边栏分组，顺序即展示顺序。
 *
 * 对齐 demo 的菜单分组（指南 / 基础 / 表单 / 反馈 / 数据展示 / 图表统计）；
 * 指南与图表统计没有契约组件，站点不设这两组，其余四组的相对顺序与 demo 一致。
 */
const CATEGORIES = [
  { key: 'basic', label: '基础', note: '无内部状态，纯 props 渲染' },
  { key: 'form', label: '表单', note: '数据录入与校验' },
  { key: 'feedback', label: '反馈', note: '浮层、状态与异步反馈' },
  { key: 'data', label: '数据展示', note: '容器、列表与排版' },
  // demo 把图表单独成组放在最后（「── 图表统计 ──」），不并入数据展示 ——
  // 图表的 props 面与交互模型和其它组件不同，混在一起反而找不到。
  { key: 'charts', label: '图表统计', note: '海岛风格图表，覆盖趋势、对比、占比与分布' },
];

/**
 * 每个组件的分组与展示信息。
 *
 * `example: true` 表示文档站已有四框架的实时预览；没有的只渲染契约表。
 * 分组不放进契约：它是站点导航的组织方式，与组件语义无关，
 * 改分组不应该要求改 20 个契约文件。
 */
const META = {
  // ── 基础 ──
  // 分组与组内次序都对齐 animal-island-ui/demo 的 MENU_ITEMS。
  // `order` 只表示本仓已移植组件的相对顺序，从 0 连续编号，不照搬 demo 的菜单下标 ——
  // demo 里 Icon（未移植）夹在 divider 与 tag 之间，直接搬下标会让 tag 变成 4 而缺号。
  title: { category: 'basic', order: 0, title: 'Title 标题', desc: '带飘带、双层纸与折角便签三种形态的装饰标题。' },
  button: { category: 'basic', order: 1, title: 'Button 按钮', desc: '六种类型、三种尺寸，支持 danger / ghost / block / loading。' },
  divider: { category: 'basic', order: 2, title: 'Divider 分割线', desc: '六种装饰分隔线，含图标循环与海浪动画。' },
  tag: { category: 'basic', order: 3, title: 'Tag 标签', desc: '四种变体与 13 种配色，可关闭、可点击。' },
  cursor: { category: 'basic', order: 4, title: 'Cursor 光标', desc: '自定义光标外壳，图像走 CSS 变量，不依赖外部图片。' },
  scrollbar: { category: 'basic', order: 5, title: 'Scrollbar 滚动条', desc: '保留原生滚动行为，只替换轨道与滑块外观。' },
  'code-block': { category: 'basic', order: 6, title: 'CodeBlock 代码块', desc: '自带语法着色与复制按钮，shell 与 JSX 两套规则。' },
  background: { category: 'basic', order: 7, title: 'Background 背景', desc: '19 种手绘壁纸，场景图走变量而非打包图片。' },
  footer: { category: 'basic', order: 8, title: 'Footer 页脚', desc: '版权行，年份缺省取当前年。' },

  // ── 表单 ──
  // demo：Input → Switch → Select → DatePicker → TimePicker → Calendar →
  // Checkbox → Radio → Rate → Form → Upload；未移植的 Form 跳过，其余原序不变。
  input: { category: 'form', order: 0, title: 'Input 输入框', desc: '受控 / 非受控、前缀后缀、可清除与校验状态。' },
  switch: { category: 'form', order: 1, title: 'Switch 开关', desc: 'role=switch 的即时开关，支持 loading 与两侧文案。' },
  select: { category: 'form', order: 2, title: 'Select 选择器', desc: '搜索过滤、清除、键盘导航与自动翻转的下拉。' },
  'date-picker': { category: 'form', order: 3, title: 'DatePicker 日期选择', desc: '日 / 月 / 年三级面板与范围双月，严格解析日期。' },
  'time-picker': { category: 'form', order: 4, title: 'TimePicker 时间选择', desc: '时 / 分 / 秒三列选择，此刻与确定、步进与自定义格式。' },
  calendar: { category: 'form', order: 5, title: 'Calendar 日历', desc: '月历面板：跨天事项按周切段，支持拖拽创建。' },
  checkbox: { category: 'form', order: 6, title: 'Checkbox 多选框', desc: '一组选项共用一个值数组，支持选项级与组级禁用。' },
  radio: { category: 'form', order: 7, title: 'Radio 单选框', desc: '原生 radio group，方向键在组内移动并立即选中。' },
  rate: { category: 'form', order: 8, title: 'Rate 评分', desc: '悬停预览、再次点击清空，键盘上下调分。' },
  // demo 里 form 在 upload 之前：表单是容器，上传是它的一种字段。
  form: { category: 'form', order: 9, title: 'Form 表单', desc: '字段状态机与校验规则在 core：24 列栅格、提交与重置，四框架共用一份语义。' },
  upload: { category: 'form', order: 10, title: 'Upload 上传', desc: '点击与拖拽两种触发，三种列表形态，准入规则与 XHR 通道在 core。' },
    chart: {
    category: 'charts',
    order: 0,
    title: 'Chart 图表',
    desc: '19 种图表类型；几何在 core，四框架渲染同一份形状描述。',
  },

  // ── 反馈 ──
  // demo：Notification → Modal → Drawer → Loading → Tooltip → Progress →
  // Skeleton → NoData → BackTop。
  notification: { category: 'feedback', order: 0, title: 'Notification 通知', desc: '命令式调用、六个位置、四种类型与自动关闭。' },
  modal: { category: 'feedback', order: 1, title: 'Modal 弹窗', desc: 'portal、焦点陷阱、Esc 与遮罩关闭、滚动锁。' },
  drawer: { category: 'feedback', order: 2, title: 'Drawer 抽屉', desc: '四向滑入、焦点陷阱与背景下沉景深。' },
  loading: {
    category: 'feedback',
    order: 3,
    title: 'Loading 加载',
    desc: '全屏落雪与帆船圆形扩散两种形态，支持延迟显示与渐变消失。',
  },
  tooltip: { category: 'feedback', order: 4, title: 'Tooltip 提示', desc: '12 个方位、三种触发方式，island 变体是有机气泡。' },
  progress: { category: 'feedback', order: 5, title: 'Progress 进度条', desc: '场景图进度、五种预设配色、波浪装饰与三种文字位置。' },
  skeleton: { category: 'feedback', order: 6, title: 'Skeleton 骨架屏', desc: '四种变体与三个预设，流光可关闭。' },
  'no-data': { category: 'feedback', order: 7, title: 'NoData 空状态', desc: '三级可见性、可选边框与操作区。' },
  'back-top': { category: 'feedback', order: 8, title: 'BackTop 回到顶部', desc: '滚动超过阈值后浮出的火箭，点击平滑回顶。' },

  // ── 数据展示 ──
  // demo：Card → Avatar → Badge → Collapse → Tabs → Table → Pagination →
  // Typewriter → Image → Carousel → Time → Countdown → CountUp。
  // AvatarGroup 是契约里的伴生组件（demo 没有独立菜单项），紧跟 Avatar。
  card: { category: 'data', order: 0, title: 'Card 卡片', desc: '两种形态、13 种配色与点阵花纹。' },
  avatar: { category: 'data', order: 1, title: 'Avatar 头像', desc: '图片 → 图标 → 文字三级回退，文字超宽自动缩放。' },
  // AvatarGroup 是 Avatar 的伴生组件：demo 里它作为 Avatar 页的一段示例出现，
  // 没有独立菜单项。这里同样并入 avatar 页（`hasExample` 走 avatar 的示例）。
  'avatar-group': { category: 'data', order: 1, title: 'AvatarGroup 头像组', desc: '叠加展示，超出 maxCount 折叠为 +N。', companionOf: 'avatar' },
  badge: { category: 'data', order: 2, title: 'Badge 徽标数', desc: '数字封顶、小圆点与独立使用。' },
  collapse: { category: 'data', order: 3, title: 'Collapse 折叠面板', desc: '受控 / 非受控展开，高度动画与键盘支持。' },
  tabs: { category: 'data', order: 4, title: 'Tabs 标签页', desc: 'roving tabindex、方向键与 Home / End 导航。' },
  table: { category: 'data', order: 5, title: 'Table 表格', desc: '斑马纹、加载遮罩、滚动容器与客户端分页。' },
  pagination: { category: 'data', order: 6, title: 'Pagination 分页', desc: '受控 / 非受控、每页条数切换、快速跳转与总条数展示。' },
  typewriter: { category: 'data', order: 7, title: 'Typewriter 打字机', desc: '逐字显示且零包裹元素。' },
  image: { category: 'data', order: 8, title: 'Image 图片', desc: '三种相框、14 种底色、懒加载与点击预览。' },
  carousel: { category: 'data', order: 9, title: 'Carousel 轮播图', desc: '自动播放、首尾循环、箭头圆点与完整键盘导航。' },
  time: { category: 'data', order: 10, title: 'Time 时钟', desc: 'HUD 风格实时时钟，显示星期、月日与 HH:MM，每秒刷新。' },
  countdown: {
    category: 'data',
    order: 11,
    title: 'Countdown 倒计时',
    desc: '滚动数字条、提醒配色与抖动，归零后停表。',
  },
  'count-up': {
    category: 'data',
    order: 12,
    title: 'CountUp 数字滚动',
    desc: '缓动插值到目标值，支持千分位、前后缀、庆祝动效与重播。',
  },
};

/**
 * 「使用示例」的代码。
 *
 * 四框架各一份，放在 `scripts/usage/` 下（按框架分文件），这里只做汇总与校验。
 * 每段是完整可运行的形式：带 import、一个 App 与 export default —— 与参考站点
 * animal-island-ui/demo 的示例一致。
 */
const usageParityProblems = checkUsageParity();
if (usageParityProblems.length > 0) {
  console.error(`[docs-data] 使用示例四框架不一致：\n  ${usageParityProblems.join('\n  ')}`);
  process.exit(1);
}

const USAGE = USAGE_BY_FRAMEWORK;

// 四份是否互相齐平由 checkUsageParity 保证；这里再核对与 META（即与契约）一致。
const missingUsage = Object.keys(META).filter((slug) => !USAGE.react[slug]);
const orphanUsage = Object.keys(USAGE.react).filter((slug) => !META[slug]);
if (missingUsage.length > 0 || orphanUsage.length > 0) {
  if (missingUsage.length > 0) {
    console.error(`[docs-data] 以下组件缺少使用示例代码：${missingUsage.join(', ')}`);
  }
  if (orphanUsage.length > 0) {
    console.error(`[docs-data] 使用示例里有 META 不存在的组件：${orphanUsage.join(', ')}`);
  }
  process.exit(1);
}

/** `no-data` → `NoData`，与四框架的导出名一致。 */
const toComponentName = (slug) =>
  slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

/**
 * 文档站有实时预览的组件 —— 由 `registry.ts` 派生，不再手写清单。
 *
 * 以前这里是一份手写的 slug 集合，而「新增示例」还需要在 `registry.ts` 里登记
 * 一次。两处清单必然漂移：Form 与 Chart 的示例文件都在、registry 也登记了，
 * 唯独这里漏了，结果页面上只有契约表、示例代码躺在磁盘上没人用。
 *
 * registry 才是唯一必要的登记处（不登记就不会被加载），所以以它为准。
 */
const EXAMPLES_ROOT = join(siteRoot, 'src', 'examples', 'docs');

/** 从 `registry.ts` 的 `EXAMPLES` 对象里取出 slug。 */
async function readExampleSlugs(framework) {
  const source = await readFile(join(EXAMPLES_ROOT, framework, 'registry.ts'), 'utf8');
  const start = source.indexOf('export const EXAMPLES');
  if (start < 0) throw new Error(`[docs-data] ${framework}/registry.ts 里没有 EXAMPLES`);

  const body = source.slice(start, source.indexOf('} as const;', start));
  return [...body.matchAll(/^\s{2}'([a-z0-9-]+)':/gm)].map((match) => match[1]);
}

/**
 * 每个框架的示例文件后缀不同，登记了就要真的有文件 ——
 * 「registry 有键但文件缺失」会在构建时炸在 import 上，提前在这里拦住更清楚。
 */
const EXAMPLE_EXTENSIONS = {
  react: ['tsx'],
  vue: ['ts'],
  solid: ['tsx'],
  svelte: ['svelte'],
};

const exampleSlugsByFramework = {};
for (const framework of Object.keys(EXAMPLE_EXTENSIONS)) {
  const slugs = await readExampleSlugs(framework);
  const missingFiles = [];

  for (const slug of slugs) {
    const candidates = EXAMPLE_EXTENSIONS[framework].map((ext) =>
      join(EXAMPLES_ROOT, framework, `${slug}.${ext}`),
    );
    const found = (await Promise.all(candidates.map(async (file) => {
      try {
        await readFile(file);
        return true;
      } catch {
        return false;
      }
    }))).some(Boolean);

    if (!found) missingFiles.push(slug);
  }

  if (missingFiles.length > 0) {
    console.error(
      `[docs-data] ${framework}/registry.ts 登记了但找不到示例文件：${missingFiles.join(', ')}`,
    );
    process.exit(1);
  }

  exampleSlugsByFramework[framework] = new Set(slugs);
}

/** 四框架的示例集合必须一致，否则某个框架的组件页会空一块。 */
const exampleReference = [...exampleSlugsByFramework.react].sort();
for (const [framework, slugs] of Object.entries(exampleSlugsByFramework)) {
  const current = [...slugs].sort();
  if (current.join(',') !== exampleReference.join(',')) {
    const missing = exampleReference.filter((slug) => !slugs.has(slug));
    const extra = current.filter((slug) => !exampleSlugsByFramework.react.has(slug));
    console.error(
      `[docs-data] ${framework} 的示例与 react 不一致` +
        `${missing.length ? `；缺少 ${missing.join(', ')}` : ''}` +
        `${extra.length ? `；多出 ${extra.join(', ')}` : ''}`,
    );
    process.exit(1);
  }
}

/** 有实时预览 = 四框架都登记了示例。 */
const WITH_EXAMPLE = exampleSlugsByFramework.react;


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

/**
 * 页面标题的配色表。
 *
 * 取自参考站 ComponentPage 的顺序（11 色，没有 app-teal / app-green）。
 * 顺序参与哈希取模，改动会让所有页面的标题换色，所以照抄原顺序而不是按字母排。
 */
const TITLE_COLORS = [
  'lime-green',
  'default',
  'app-pink',
  'purple',
  'app-blue',
  'app-yellow',
  'app-orange',
  'app-red',
  'yellow-green',
  'brown',
  'warm-peach-pink',
];

/**
 * 按 slug 稳定地取一个标题配色。
 *
 * 参考站用 `abs(字符码求和) % 颜色数`：同一组件每次刷新都是同一个颜色，
 * 不同组件尽量分散。这里沿用同一算法与同一张配色表，所以稳定性和分散度一致。
 *
 * 输入用本仓的 slug 而不是参考站的菜单 key。两者的差异只在三处
 * （back-top / backtop、divider / divider-comp、code-block / codeblock），
 * 那三个组件在这里会取到与参考站不同的颜色。为这点差异维护一张 key 映射表
 * 不值得 —— 排版要跟的是「每页一色、按页面稳定」这个行为。
 */
function titleColorOf(slug) {
  const sum = [...slug].reduce((total, char) => total + char.charCodeAt(0), 0);
  return TITLE_COLORS[sum % TITLE_COLORS.length];
}

/**
 * 把契约里的 `'small' | 'middle' | 'large' = 'middle'` 拆成三列。
 *
 * 用 lastIndexOf 而不是 split：类型本身不会含 ` = `，但表达式默认值可能带空格。
 */
function toPropRows(props, propDocs) {
  return Object.entries(props)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, declaration]) => {
      const at = declaration.lastIndexOf(' = ');
      return {
        name,
        desc: propDocs[name] ?? null,
        type: at === -1 ? declaration : declaration.slice(0, at),
        defaultValue: at === -1 ? null : declaration.slice(at + 3),
      };
    });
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
      // 页面标题的飘带配色（按 slug 稳定取值，见 titleColorOf）。
      titleColor: titleColorOf(slug),
      desc: meta.desc,
      category: meta.category,
      level: contract.level,
      props: contract.props,
      // props 表的「说明」列。键与 props 对齐由契约校验保证。
      propDocs: contract.propDocs ?? {},
      // props 表按行组装好，页面直接渲染。
      //
      // 契约把类型与默认值写在同一个字符串里（`'small' | 'middle' = 'middle'`），
      // 拆列属于数据加工，放在生成阶段做，页面就不必对着 JSON 的联合类型做断言。
      propRows: toPropRows(contract.props, contract.propDocs ?? {}),
      parts: contract.parts,
      state: contract.state,
      messages: contract.messages,
      keyboard: contract.keyboard,
      structure: contract.structure,
      decisions: contract.decisions,
      usage: {
        react: USAGE.react[slug],
        vue: USAGE.vue[slug],
        solid: USAGE.solid[slug],
        svelte: USAGE.svelte[slug],
      },
      hasExample: WITH_EXAMPLE.has(slug),
    };
  });

/**
 * 组内按 demo 的语义次序排列（`order`），而不是 slug 字母序。
 *
 * 字母序会让「基础」以 BackTop、Background 开头、「表单」以 Checkbox 开头，
 * 读起来没有主次；参考站点是按「先常用、后补充」手工排的，这里沿用同一套序号。
 */
/**
 * 伴生组件不进菜单。
 *
 * `avatar-group` 在契约里单列（有自己的 props 与 DOM），但 demo 把它作为 Avatar 页的
 * 一段示例，没有独立入口。数据和页面都保留（`/components/react/avatar-group` 仍可访问），
 * 只是不出现在侧边栏与索引页 —— 否则用户会以为它是和 Avatar 并列的一个组件。
 */
const isCompanion = (slug) => Boolean(META[slug].companionOf);

const categories = CATEGORIES.map((category) => ({
  ...category,
  components: components
    .filter((item) => item.category === category.key && !isCompanion(item.slug))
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
