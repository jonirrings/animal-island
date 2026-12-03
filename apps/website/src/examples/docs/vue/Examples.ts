/**
 * 文档站示例（Vue）。
 *
 * 与 React / Solid 版结构一一对应：分组标签 + 变体行。
 * 用渲染函数而不是 SFC：按 slug 分支在模板里要写 20 个 `v-if`。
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
} from '@animal-island/vue';
import { SearchIcon, StarIcon, BellIcon, FlameIcon, GiftIcon, ImageIcon, CoffeeCupIcon, RabbitIcon, OwlIcon, CameraIcon, SunIcon, RainbowIcon, CloudIcon, LeafIcon, MushroomIcon, StrawberryIcon, DonutIcon, IcecreamIcon, CoffeeIcon, BalloonIcon, RocketIcon, SailboatIcon, MusicIcon, HeartIcon } from '@animal-island/vue-icons';
import { defineComponent, h, ref, type VNode } from 'vue';
import type {
  BackgroundType,
  BadgeColor,
  CardColor,
  CardPattern,
  TagColor,
  TitleColor,
} from '@animal-island/vue';

const lbl = (text: string): VNode => h('p', { class: 'docs-demo__label' }, text);
const r = (...children: VNode[]): VNode => h('div', { class: 'docs-preview__row' }, children);
const grid = (style: Record<string, string>, ...children: VNode[]): VNode =>
  h('div', { style }, children);
const txt = (tag: string, text: string) => h(tag, text);

const chip = (text: string): VNode =>
  h(
    'span',
    { style: { display: 'inline-block', padding: '8px 14px', background: '#f5f0e6', borderRadius: '10px' } },
    text,
  );

const tabs = [
  { key: 'overview', label: '概览', children: h('span', '概览面板：展示组件的基本用法与默认表现。') },
  { key: 'usage', label: '用法', children: h('span', '用法面板：切换标签时只渲染当前项的内容。') },
  { key: 'api', label: 'API', children: h('span', 'API 面板：props、事件与键盘行为都由契约定义。') },
];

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

export default defineComponent({
  name: 'DocsExample',
  props: { slug: { type: String, required: true } },
  setup(props) {
    const modalOpen = ref<null | 'base' | 'game' | 'footer' | 'notype' | 'mask'>(null);
    const closeModal = () => {
      modalOpen.value = null;
    };
    const progressPercent = ref(40);
    const skeletonLoading = ref(true);
    const tabKey = ref('overview');
    const noDataQuery = ref('星星');
    const noDataIslands = (query: string) => ['薄荷岛', '蜜桃岛', '珊瑚岛'].filter((name) => name.includes(query));
    const tagItems = ref([
      { name: 'Apple', color: 'app-pink' as TagColor },
      { name: 'Banana', color: 'app-yellow' as TagColor },
      { name: 'Grape', color: 'purple' as TagColor },
      { name: 'Blueberry', color: 'app-blue' as TagColor },
      { name: 'Mint', color: 'app-teal' as TagColor },
      { name: 'Lime', color: 'lime-green' as TagColor },
      { name: 'Orange', color: 'app-orange' as TagColor },
    ]);
    const uploadPercent = ref(0);
    const uploading = ref(false);
    const expPercent = ref(72);
    let uploadTimer: ReturnType<typeof setInterval> | undefined;
    const startUpload = () => {
      uploadPercent.value = 0;
      uploading.value = true;
      if (uploadTimer) clearInterval(uploadTimer);
      uploadTimer = setInterval(() => {
        if (uploadPercent.value >= 100) {
          if (uploadTimer) clearInterval(uploadTimer);
          setTimeout(() => {
            uploading.value = false;
          }, 600);
          return;
        }
        uploadPercent.value += 5;
      }, 220);
    };

    return () => {
      switch (props.slug) {
        case 'title':
          return [
            lbl('全部类型（三种 variant）'),
            r(
              h(Title, { variant: 'ribbon' }, () => '飘带类型'),
              h(Title, { variant: 'layer' }, () => '双层纸'),
              h(Title, { variant: 'tab' }, () => '折角便签'),
            ),
            lbl('配色变体（13 色全展开）'),
            grid(
              { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px', width: '100%' },
              ...PALETTE.map(([color, cn]) => h(Title, { color: color as TitleColor, size: 'small' }, () => cn)),
            ),
            lbl('size 尺寸'),
            r(
              h(Title, { size: 'small' }, () => 'Small'),
              h(Title, { size: 'middle' }, () => 'Middle'),
              h(Title, { size: 'large' }, () => 'Large'),
            ),
            lbl('支持英文文案'),
            h(Title, null, () => "LET'S PLAY!"),
            lbl('飘带 Ribbon'),
            h(Title, { variant: 'ribbon' }, () => '飘带类型'),
            lbl('双层纸 Layer'),
            r(
              h(Title, { variant: 'layer', color: 'app-yellow' }, () => '蜂蜜阳光'),
              h(Title, { variant: 'layer', color: 'app-blue' }, () => '海风信箱'),
            ),
            lbl('折角便签 Tab'),
            r(
              h(Title, { variant: 'tab', color: 'lime-green' }, () => '青柠苏打'),
              h(Title, { variant: 'tab', color: 'brown' }, () => '热可可'),
            ),
          ];

        case 'button':
          return [
            lbl('type 类型'),
            r(
              h(Button, { type: 'primary' }, () => 'Primary'),
              h(Button, null, () => 'Default'),
              h(Button, { type: 'dashed' }, () => 'Dashed'),
              h(Button, { type: 'text' }, () => 'Text'),
              h(Button, { type: 'link' }, () => 'Link'),
            ),
            lbl('danger / ghost / loading / disabled'),
            r(
              h(Button, { type: 'primary', danger: true }, () => 'Danger'),
              h(Button, { type: 'primary', ghost: true }, () => 'Ghost'),
              h(Button, { type: 'primary', loading: true }, () => 'Loading'),
              h(Button, { type: 'primary', disabled: true }, () => 'Disabled'),
            ),
            lbl('size 尺寸'),
            r(
              h(Button, { type: 'primary', size: 'small' }, () => 'Small'),
              h(Button, { type: 'primary', size: 'middle' }, () => 'Middle'),
              h(Button, { type: 'primary', size: 'large' }, () => 'Large'),
            ),
            lbl('icon 图标'),
            r(
              h(Button, { type: 'primary', icon: h(SearchIcon) }, () => '搜索'),
              h(Button, { icon: h(StarIcon) }, () => '收藏'),
            ),
            lbl('block 块级'),
            grid({ maxWidth: '320px' }, h(Button, { type: 'primary', block: true }, () => 'Block')),
            lbl('danger 组合'),
            r(
              h(Button, { type: 'primary', danger: true }, () => 'Primary Danger'),
              h(Button, { danger: true }, () => 'Default Danger'),
              h(Button, { type: 'dashed', danger: true }, () => 'Dashed Danger'),
              h(Button, { type: 'text', danger: true }, () => 'Text Danger'),
              h(Button, { type: 'link', danger: true }, () => 'Link Danger'),
            ),
          ];

        case 'divider':
          return [
            lbl('六种装饰'),
            grid(
              { width: '100%' },
              h(Divider),
              h(Divider, { type: 'thin' }),
              h(Divider, { type: 'hairline' }),
              h(Divider, { type: 'wave-yellow' }),
              h(Divider, { type: 'squiggle' }),
              h(Divider, { type: 'ocean-wave' }),
            ),
            lbl('icon 图标循环'),
            grid({ width: '100%' }, h(Divider, { icon: StarIcon, iconSize: 20, iconGap: 16 })),
          ];

        case 'tag':
          return [
            lbl('variant 风格变体（含带图标标签）'),
            r(
              h(Tag, { variant: 'solid' }, () => 'solid'),
              h(Tag, { variant: 'outlined', color: 'app-blue' }, () => 'outlined'),
              h(Tag, { variant: 'soft', color: 'app-green' }, () => 'soft'),
              h(Tag, { variant: 'dashed', color: 'app-orange' }, () => 'dashed'),
              h(Tag, { variant: 'soft', color: 'app-red' }, () => [
                h(FlameIcon, { size: 18, style: { verticalAlign: 'middle' } }),
                ' hot',
              ]),
            ),
            lbl('size 尺寸'),
            r(
              h(Tag, { size: 'small', color: 'app-blue' }, () => 'small'),
              h(Tag, { size: 'medium', color: 'app-blue' }, () => 'medium'),
              h(Tag, { size: 'large', color: 'app-blue' }, () => 'large'),
            ),
            ...TAG_VARIANTS.flatMap((variant) => [
              lbl(`color 颜色（${variant} · 13 色）`),
              grid(
                { display: 'flex', flexWrap: 'wrap', gap: '8px', width: '100%' },
                ...TAG_COLORS.map((color) => h(Tag, { variant, color }, () => color)),
              ),
            ]),
            lbl('closable 可关闭（点击 × 移除）'),
            grid(
              { display: 'flex', flexWrap: 'wrap', gap: '8px', width: '100%' },
              ...tagItems.value.map((item) =>
                h(
                  Tag,
                  {
                    color: item.color,
                    closable: true,
                    onClose: () => {
                      tagItems.value = tagItems.value.filter((entry) => entry.name !== item.name);
                    },
                  },
                  () => item.name,
                ),
              ),
              ...(tagItems.value.length === 0
                ? [h('span', { style: { fontSize: '12px', color: '#a0936e' } }, '所有标签都已关闭')]
                : []),
            ),
            lbl('onClick 可点击 / disabled'),
            r(
              h(Tag, { color: 'app-blue', onClick: () => {} }, () => '可点击'),
              h(Tag, { variant: 'outlined', color: 'app-green', onClick: () => {} }, () => 'outlined 可点击'),
              h(Tag, { color: 'brown', onClick: () => {}, disabled: true }, () => 'disabled'),
            ),
          ];

        case 'scrollbar':
          return [
            lbl('vertical（默认）'),
            h(
              Scrollbar,
              { height: '110px', width: '240px', showTrack: true },
              {
                default: () =>
                  grid(
                    { padding: '12px', fontSize: '13px', lineHeight: '2' },
                    ...Array.from({ length: 10 }, (_, i) => txt('div', `第 ${i + 1} 行内容`)),
                  ),
              },
            ),
            lbl('horizontal'),
            h(
              Scrollbar,
              { direction: 'horizontal', width: '240px', height: '70px', showTrack: true },
              {
                default: () =>
                  h(
                    'div',
                    { style: { width: '720px', padding: '12px', fontSize: '13px', whiteSpace: 'nowrap' } },
                    '横向滚动的内容，总宽度远超容器，所以会出现横向滑块。',
                  ),
              },
            ),
            lbl('与原生滚动条对比'),
            grid(
              { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px', width: '100%', maxWidth: '520px' },
              h(
                'div',
                {
                  style: {
                    height: '90px',
                    overflow: 'auto',
                    scrollbarWidth: 'thin',
                    padding: '8px',
                    fontSize: '13px',
                    background: '#fffdf7',
                    borderRadius: '10px',
                  },
                },
                Array.from({ length: 6 }, (_, i) => txt('div', `原生第 ${i + 1} 行`)),
              ),
              h(
                Scrollbar,
                { height: '90px', showTrack: true },
                {
                  default: () =>
                    grid(
                      { padding: '8px', fontSize: '13px' },
                      ...Array.from({ length: 6 }, (_, i) => txt('div', `组件第 ${i + 1} 行`)),
                    ),
                },
              ),
            ),
            lbl('showTrack + thumbColor（跟随主题变量）'),
            h(
              Scrollbar,
              { height: '80px', width: '240px', showTrack: true, thumbColor: 'var(--animal-primary-color, #19c8b9)' },
              {
                default: () =>
                  grid(
                    { padding: '12px', fontSize: '13px' },
                    ...Array.from({ length: 8 }, (_, i) => txt('div', `第 ${i + 1} 行`)),
                  ),
              },
            ),
            lbl('thumbSize=0（隐藏滚动条，仍可滚动）'),
            h(
              Scrollbar,
              { height: '80px', width: '240px', thumbSize: 0 },
              {
                default: () =>
                  grid(
                    { padding: '12px', fontSize: '13px' },
                    ...Array.from({ length: 8 }, (_, i) => txt('div', `第 ${i + 1} 行`)),
                  ),
              },
            ),
          ];

        case 'background':
          return [
            lbl('全部 19 种类型（dots-* 底色对应 Card pattern-* 系列）'),
            grid(
              { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px', width: '100%' },
              ...BACKGROUND_TYPES.map(([type, cn]) =>
                h(
                  Background,
                  { type, style: { padding: '16px', borderRadius: '12px', minHeight: '84px', fontSize: '13px' } },
                  () => [
                    h('span', { style: { display: 'block', fontWeight: 600 } }, type),
                    h('span', { style: { display: 'block', fontSize: '12px', opacity: 0.85 } }, cn),
                  ],
                ),
              ),
            ),
            lbl('承载内容（children 渲染在图案之上）'),
            h(
              Background,
              { type: 'sprinkles', style: { padding: '24px', borderRadius: '12px', minHeight: '100px' } },
              () => h('span', '卡片内容、表单、图表都可以放在这里'),
            ),
          ];

        case 'footer':
          return [
            lbl('默认文案'),
            h(Footer),
            lbl('自定义文字与年份'),
            h(Footer, { text: '保留所有权利。', year: 2024 }),
            lbl('自定义样式'),
            h(Footer, { text: '保留所有权利。', year: 2024, style: { padding: '16px', borderRadius: '12px' } }),
          ];

        case 'input':
          return [
            lbl('size 尺寸'),
            grid(
              { display: 'grid', gap: '8px', maxWidth: '320px' },
              h(Input, { size: 'small', placeholder: 'Small' }),
              h(Input, { size: 'middle', placeholder: 'Middle' }),
              h(Input, { size: 'large', placeholder: 'Large' }),
            ),
            lbl('allowClear'),
            grid(
              { display: 'grid', gap: '8px', maxWidth: '320px' },
              h(Input, { defaultValue: '可清除的内容', allowClear: true }),
              h(Input, { defaultValue: '禁用时不可清除', allowClear: true, disabled: true }),
            ),
            lbl('prefix / suffix'),
            grid(
              { display: 'grid', gap: '8px', maxWidth: '320px' },
              // 用插槽而不是 prefix prop：Vue 的运行时 prop 校验会把 VNode 字符串化，
              // 遇到 vnode→component 的循环引用会抛错。插槽是 Vue 的惯用写法。
              h(Input, { placeholder: '前缀图标' }, { prefix: () => h(SearchIcon, { size: 16 }) }),
              h(Input, { placeholder: '后缀文字' }, { suffix: () => '.com' }),
            ),
            lbl('status 校验状态'),
            grid(
              { display: 'grid', gap: '8px', maxWidth: '320px' },
              h(Input, { defaultValue: '校验失败', status: 'error' }),
              h(Input, { defaultValue: '需要注意', status: 'warning' }),
            ),
            lbl('shadow 投影'),
            grid({ maxWidth: '320px' }, h(Input, { placeholder: '带底部投影', shadow: true })),
            lbl('disabled 禁用'),
            grid({ maxWidth: '320px' }, h(Input, { defaultValue: '不可编辑', disabled: true })),
          ];

        case 'progress':
          return [
            lbl('经典场景 — 上传 / 经验 / 任务'),
            grid(
              { display: 'grid', gap: '18px', width: '100%', maxWidth: '560px' },
              h('div', [
                h('div', { style: { fontSize: '12px', color: '#9f927d', marginBottom: '4px', fontWeight: 600 } }, '岛屿截图上传'),
                h(Progress, {
                  percent: uploadPercent.value,
                  infoFormat: (percent: number) => (percent >= 100 ? '上传完成 ✓' : `${Math.round(percent)}%`),
                }),
                h('div', { style: { marginTop: '8px' } }, [
                  h(
                    Button,
                    { size: 'small', type: 'primary', disabled: uploading.value, onClick: startUpload },
                    () => (uploading.value ? '上传中…' : '开始上传'),
                  ),
                ]),
              ]),
              h('div', [
                h('div', { style: { fontSize: '12px', color: '#9f927d', marginBottom: '4px', fontWeight: 600 } }, '岛屿评价经验'),
                h(Progress, {
                  percent: expPercent.value,
                  infoFormat: (percent: number) => `${Math.round((percent / 100) * 5000)} / 5000 星`,
                }),
                h('div', { style: { marginTop: '8px', display: 'flex', gap: '8px' } }, [
                  h(
                    Button,
                    { size: 'small', onClick: () => { expPercent.value = Math.max(0, expPercent.value - 10); } },
                    () => '−10',
                  ),
                  h(
                    Button,
                    { size: 'small', onClick: () => { expPercent.value = Math.min(100, expPercent.value + 10); } },
                    () => '+10',
                  ),
                ]),
              ]),
              h('div', [
                h('div', { style: { fontSize: '12px', color: '#9f927d', marginBottom: '4px', fontWeight: 600 } }, '今日 DIY 任务'),
                h(Progress, { percent: 60, infoFormat: (percent: number) => `${Math.round((percent / 100) * 10)} / 10` }),
              ]),
            ),
            lbl('基础用法（25 / 50 / 100）'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Progress, { percent: 25 }),
              h(Progress, { percent: 50 }),
              h(Progress, { percent: 100 }),
            ),
            lbl('受控 percent'),
            r(
              h(Button, { size: 'small', onClick: () => { progressPercent.value = Math.max(0, progressPercent.value - 10); } }, () => '-10'),
              h(Button, { size: 'small', onClick: () => { progressPercent.value = Math.min(100, progressPercent.value + 10); } }, () => '+10'),
            ),
            h(Progress, { percent: progressPercent.value }),
            lbl('size 尺寸'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Progress, { percent: 40, size: 'small' }),
              h(Progress, { percent: 60, size: 'middle' }),
              h(Progress, { percent: 80, size: 'large' }),
            ),
            lbl('wave 波浪装饰'),
            h(Progress, { percent: 35, wave: true }),
            lbl('infoPosition 文字位置'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Progress, { percent: 50, infoPosition: 'right' }),
              h(Progress, { percent: 50, infoPosition: 'top' }),
              h(Progress, { percent: 50, infoPosition: 'inside' }),
            ),
            lbl('variant 场景图（4 种全展开）'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Progress, { percent: 70, variant: 'sweet-corner' }),
              h(Progress, { percent: 70, variant: 'forest-grove' }),
              h(Progress, { percent: 70, variant: 'starry-camp' }),
              h(Progress, { percent: 70, variant: 'coffee-break' }),
            ),
            lbl('完成态 / 自定义颜色'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Progress, { percent: 100 }),
              h(Progress, { percent: 45, color: '#889df0' }),
            ),
            lbl('duration=0 关闭动画 / showInfo=false 只渲染条'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Progress, { percent: 65, duration: 0 }),
              h(Progress, { percent: 65, showInfo: false }),
            ),
            lbl('infoFormat 自定义文案'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Progress, { percent: 60, infoFormat: (percent: number) => `${percent / 10} / 10 任务` }),
              h(Progress, { percent: 72, infoFormat: (percent: number) => `经验 ${percent}/100` }),
            ),
          ];

        case 'skeleton':
          return [
            lbl('text / circle / rect'),
            r(
              h(Skeleton, { width: '160px' }),
              h(Skeleton, { variant: 'circle', widthValue: 48 }),
              h(Skeleton, { variant: 'rect', widthValue: 120, heightValue: 72 }),
            ),
            lbl('paragraph 段落（rows / rowWidths）'),
            grid({ width: '100%', maxWidth: '360px' }, h(Skeleton, { variant: 'paragraph', rows: 4 })),
            lbl('预设：Button / Input / Avatar'),
            r(h(SkeletonButton), h(SkeletonInput), h(SkeletonAvatar)),
            lbl('active=false 关闭流光'),
            h(Skeleton, { width: '200px', active: false }),
            lbl('loading 切换（false 时渲染 children）'),
            h(Button, { size: 'small', onClick: () => { skeletonLoading.value = !skeletonLoading.value; } }, () =>
              skeletonLoading.value ? '模拟加载完成' : '重新加载',
            ),
            grid(
              { marginTop: '12px', width: '100%', maxWidth: '320px' },
              h(Skeleton, { loading: skeletonLoading.value }, {
                default: () => h('p', { style: { margin: 0 } }, '内容已经加载完成，骨架屏切换为真实内容。'),
              }),
            ),
          ];

        case 'no-data':
          return [
            lbl('default / search / simple'),
            grid(
              { display: 'grid', gap: '12px', width: '100%' },
              h(NoData),
              h(NoData, { variant: 'search' }),
              h(NoData, { variant: 'simple', title: '没有内容' }),
            ),
            lbl('description + extra 操作区'),
            h(NoData, {
              title: '暂无数据',
              description: '试试换个关键词，或稍后再来。',
              extra: h(Button, { size: 'small' }, () => '重试'),
            }),
            lbl('bordered 边框'),
            h(NoData, { bordered: true, title: '带虚线边框' }),
            lbl('size 三档'),
            grid(
              { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', width: '100%' },
              h(NoData, { size: 'small', bordered: true, title: '小尺寸' }),
              h(NoData, { size: 'medium', bordered: true, title: '标准尺寸' }),
              h(NoData, { size: 'large', bordered: true, title: '大尺寸' }),
            ),
            lbl('icon=null（仅文字）'),
            h(NoData, {
              icon: null,
              title: '仅文字提示',
              description: '图标、标题、说明与操作区都可以单独配置。',
            }),
            lbl('搜索无结果 + extra 中的恢复动作'),
            grid(
              { width: '100%', maxWidth: '360px' },
              h(Input, {
                placeholder: '搜索岛屿名称',
                // Vue 的 Input 受控走 v-model（modelValue + onUpdate:modelValue）。
                modelValue: noDataQuery.value,
                'onUpdate:modelValue': (value: string | undefined) => {
                  noDataQuery.value = value ?? '';
                },
              }),
            ),
            ...(noDataIslands(noDataQuery.value).length > 0
              ? [
                  h(
                    'ul',
                    { 'aria-label': '岛屿搜索结果', style: { fontSize: '14px', lineHeight: '1.9' } },
                    noDataIslands(noDataQuery.value).map((name) => h('li', name)),
                  ),
                ]
              : [
                  h(NoData, {
                    variant: 'search',
                    title: `没有找到“${noDataQuery.value}”`,
                    description: '试试其他名称，或清除条件查看全部岛屿。',
                    extra: h(
                      Button,
                      {
                        size: 'small',
                        onClick: () => {
                          noDataQuery.value = '';
                        },
                      },
                      () => '清除搜索',
                    ),
                  }),
                ]),
          ];

        case 'card':
          return [
            lbl('type="default"（短文本 / 长文本）'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Card, null, () => h('p', '基础卡片')),
              h(Card, { style: { maxWidth: '560px' } }, () =>
                h(
                  'p',
                  '长文本卡片示例：卡片组件适合展示一段介绍文字、列表内容或图文混排信息，内容过长时会自动换行并保持内边距一致。',
                ),
              ),
            ),
            lbl('type="dashed"'),
            grid(
              { display: 'grid', gap: '10px', width: '100%' },
              h(Card, { type: 'dashed' }, () => h('p', '虚线边框卡片')),
              h(Card, { type: 'dashed', style: { maxWidth: '360px' } }, () =>
                h('p', '欢迎来到小岛！虚线边框适合用于轻量提示或次要信息展示。'),
              ),
            ),
            lbl('hoverable 启用 hover（默认关闭）'),
            h(Card, { hoverable: true, style: { maxWidth: '260px' } }, () => h('p', '鼠标移上来看看')),
            lbl('pattern — 风格花纹（14 种全展开）'),
            grid(
              { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px', width: '100%' },
              ...CARD_PATTERNS.map((pattern) =>
                h(Card, { pattern }, () => [
                  h('div', { style: { fontWeight: 700, fontSize: '14px', marginBottom: '4px' } }, pattern),
                  h(
                    'div',
                    { style: { fontSize: '12px', opacity: 0.85 } },
                    pattern === 'none' ? '无花纹' : PALETTE.find(([value]) => value === pattern)?.[1],
                  ),
                ]),
              ),
            ),
            lbl('color 配色（13 色全展开）'),
            grid(
              { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px', width: '100%' },
              ...CARD_COLORS.map((color) =>
                h(Card, { color, style: { padding: '16px 20px' } }, () => [
                  h('div', { style: { fontWeight: 700, fontSize: '14px', marginBottom: '4px' } }, color),
                  h(
                    'div',
                    { style: { fontSize: '12px', opacity: 0.85 } },
                    PALETTE.find(([value]) => value === color)?.[1],
                  ),
                ]),
              ),
            ),
          ];

        case 'collapse':
          return [
            lbl('基础用法'),
            h(Collapse, { question: '什么是 Animal Island？', answer: '一套手绘风格的四框架组件库。' }),
            lbl('defaultExpanded'),
            h(Collapse, { question: '默认展开', answer: '这条默认是展开的。', defaultExpanded: true }),
            lbl('disabled'),
            h(Collapse, { question: '禁用', answer: '禁用时点击不切换。', disabled: true }),
          ];

        case 'tabs':
          return [
            lbl('基础用法（方向键 / Home / End 导航）'),
            h(Tabs, { items: tabs, ariaLabel: '示例标签页' }),
            lbl('shadow=false'),
            h(Tabs, { items: tabs, ariaLabel: '无阴影', shadow: false }),
            lbl('受控 activeKey + onChange'),
            h(Tabs, {
              items: tabs,
              activeKey: tabKey.value,
              onChange: (key: string) => {
                tabKey.value = key;
              },
              ariaLabel: '受控标签页',
            }),
            h('p', { class: 'docs-preview__note' }, `当前激活：${tabKey.value}`),
            lbl('defaultActiveKey 非受控初值'),
            h(Tabs, { items: tabs, defaultActiveKey: 'usage', ariaLabel: '默认激活用法' }),
          ];

        case 'avatar':
          return [
            lbl('基础用法：文字 / 图标 / 图片三种形态'),
            r(
              h(Avatar, null, () => '岛'),
              h(Avatar, { icon: h(ImageIcon, { size: 22 }) }),
              h(Avatar, { src: '/docs/scenes/sweet-corner.svg', alt: '岛屿风景' }),
            ),
            lbl('形状：圆形 / 方形'),
            r(
              h(Avatar, { shape: 'circle' }, () => '圆'),
              h(Avatar, { shape: 'circle', icon: h(StarIcon, { size: 22 }) }),
              h(Avatar, { shape: 'square' }, () => '方'),
              h(Avatar, { shape: 'square', icon: h(StarIcon, { size: 22 }) }),
            ),
            lbl('尺寸：预设三档 + 任意数值'),
            r(
              h(Avatar, { size: 'small' }, () => 'S'),
              h(Avatar, { size: 'middle' }, () => 'M'),
              h(Avatar, { size: 'large' }, () => 'L'),
              h(Avatar, { size: 64 }, () => '64'),
              h(Avatar, { size: 96, src: '/docs/scenes/coffee-break.svg', alt: '岛屿远眺' }),
            ),
            lbl('图片头像'),
            r(
              h(Avatar, { src: '/docs/scenes/sweet-corner.svg', alt: '示例图片' }),
              h(Avatar, { src: '/docs/scenes/coffee-break.svg', alt: '示例图片', size: 'large' }),
            ),
            lbl('加载失败回退（依次尝试 icon → 文字）'),
            r(
              h(Avatar, { src: '/broken-avatar.png', icon: h(StarIcon, { size: 22 }) }),
              h(Avatar, { src: '/broken-avatar.png' }, () => '岛'),
            ),
            lbl('图标头像：20 个图标作为 children'),
            grid(
              { display: 'flex', flexWrap: 'wrap', gap: '12px', width: '100%' },
              ...ICON_AVATARS.map((Icon) => h(Avatar, { size: 'middle' }, () => h(Icon))),
            ),
          ];

        case 'avatar-group':
          return [
            lbl('maxCount=3 折叠为 +N'),
            h(AvatarGroup, { maxCount: 3 }, {
              default: () => ['A', 'B', 'C', 'D', 'E'].map((ch) => h(Avatar, null, () => ch)),
            }),
            lbl('组级 size 下发给未指定尺寸的子项'),
            h(AvatarGroup, { size: 'small' }, {
              default: () => ['A', 'B', 'C'].map((ch) => h(Avatar, null, () => ch)),
            }),
            lbl('组级 shape / gap 透传'),
            h(AvatarGroup, { size: 'small', shape: 'square', gap: 12 }, {
              default: () => ['甲', '乙', '丙'].map((ch) => h(Avatar, null, () => ch)),
            }),
          ];

        case 'badge':
          return [
            lbl('基本：包裹图标 / 头像'),
            r(
              h(Badge, { count: 5 }, { default: () => h(Avatar, { shape: 'square', size: 'large' }, () => h(BellIcon, { size: 24 })) }),
              h(Badge, { count: 12 }, { default: () => h(Avatar, { shape: 'square', size: 'large' }, () => '狸') }),
              h(
                Badge,
                { count: h(GiftIcon, { size: 12 }), color: 'purple' },
                { default: () => h(Avatar, { shape: 'square', size: 'large' }, () => '礼') },
              ),
            ),
            lbl('count=0 默认隐藏，showZero 强制展示'),
            r(
              h(Badge, { count: 0 }, { default: () => chip('默认隐藏') }),
              h(Badge, { count: 0, showZero: true }, { default: () => chip('showZero') }),
            ),
            lbl('独立使用：不包裹任何元素'),
            r(
              h(Badge, { count: 11 }),
              h(Badge, { count: 25, color: 'app-teal' }),
              h(Badge, { count: '新', color: 'app-orange' }),
              h(Badge, { count: 0, showZero: true, color: 'brown' }),
            ),
            lbl('封顶数字：超过 overflowCount（默认 99）显示为「99+」'),
            r(
              h(Badge, { count: 99 }, { default: () => chip('99') }),
              h(Badge, { count: 100 }, { default: () => chip('100 → 99+') }),
              h(Badge, { count: 100, overflowCount: 10 }, { default: () => chip('10 封顶') }),
              h(Badge, { count: 1000, overflowCount: 999 }, { default: () => chip('999 封顶') }),
            ),
            lbl('小红点（无具体数字）'),
            r(
              h(Badge, { dot: true }, { default: () => chip('通知') }),
              h(Badge, { dot: true, color: 'app-green' }, { default: () => h(BellIcon, { size: 26 }) }),
              h(Badge, { dot: true, color: 'app-teal' }, { default: () => chip('一段文字') }),
            ),
            lbl('size 尺寸（medium / small）'),
            r(
              h(Badge, { count: 5, size: 'medium' }, { default: () => chip('M') }),
              h(Badge, { count: 5, size: 'small' }, { default: () => chip('S') }),
              h(Badge, { count: 5, size: 'small', color: 'app-blue' }),
            ),
            lbl('color 多彩徽标（12 色全展开）'),
            grid(
              { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '12px', width: '100%' },
              ...BADGE_COLORS.map((color) =>
                h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' } }, [
                  h(Badge, { count: 12, color }),
                  h('span', color),
                ]),
              ),
            ),
          ];

        case 'cursor':
          return [
            lbl('默认 forceAll（容器内所有元素都用手绘箭头）'),
            h(Cursor, null, {
              default: () =>
                h(
                  'div',
                  { style: { padding: '16px 20px', background: '#fffdf7', borderRadius: '12px' } },
                  '鼠标移入后整块区域都是手绘箭头。',
                ),
            }),
            lbl('forceAll=false（交互元素保留 pointer）'),
            h(Cursor, { forceAll: false }, {
              default: () =>
                h(
                  'div',
                  { style: { padding: '16px 20px', background: '#fffdf7', borderRadius: '12px' } },
                  '鼠标移入会变成手绘箭头，里面的链接仍是 pointer。',
                ),
            }),
            lbl('type=raindrop'),
            h(Cursor, { type: 'raindrop', forceAll: false }, {
              default: () =>
                h(
                  'div',
                  { style: { padding: '16px 20px', background: '#fffdf7', borderRadius: '12px' } },
                  '蓝色雨滴光标',
                ),
            }),
          ];

        case 'modal':
          return [
            lbl('基础弹窗（variant=default，默认 footer）'),
            r(
              h(Button, { type: 'primary', onClick: () => { modalOpen.value = 'base'; } }, () => '基础弹窗'),
              h(Button, { onClick: () => { modalOpen.value = 'game'; } }, () => '异形弹窗'),
            ),
            lbl('自定义 footer / 关闭打字机 / 自定义遮罩'),
            r(
              h(Button, { onClick: () => { modalOpen.value = 'footer'; } }, () => '自定义 footer'),
              h(Button, { onClick: () => { modalOpen.value = 'notype'; } }, () => '关闭打字机'),
              h(Button, { onClick: () => { modalOpen.value = 'mask'; } }, () => '浅色遮罩'),
            ),
            h(
              Modal,
              { open: modalOpen.value === 'base', variant: 'default', title: '博物馆捐赠', onClose: closeModal, onOk: closeModal },
              { default: () => '是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的。' },
            ),
            h(
              Modal,
              { open: modalOpen.value === 'game', variant: 'game', onClose: closeModal, onOk: closeModal },
              { default: () => '钓到石头了！竟然连这种都能钓起来……' },
            ),
            h(
              Modal,
              {
                open: modalOpen.value === 'footer',
                variant: 'default',
                title: '确认操作',
                onClose: closeModal,
                footer: h('div', { style: { display: 'flex', gap: '8px' } }, [
                  h(Button, { onClick: closeModal }, () => '再想想'),
                  h(Button, { type: 'primary', danger: true, onClick: closeModal }, () => '确认搬家'),
                ]),
              },
              { default: () => '确定要让这位居民搬走吗？这个操作不可撤销。' },
            ),
            h(
              Modal,
              { open: modalOpen.value === 'notype', variant: 'default', title: '天气预报', typewriter: false, onClose: closeModal, onOk: closeModal },
              { default: () => '明天天气晴朗，气温 20-28°C，适合外出活动！' },
            ),
            h(
              Modal,
              {
                open: modalOpen.value === 'mask',
                variant: 'default',
                title: '浅色遮罩',
                maskStyle: { background: 'rgba(0, 0, 0, 0.08)' },
                onClose: closeModal,
                onOk: closeModal,
              },
              { default: () => '这是一个浅色遮罩的弹窗，遮罩几乎透明。' },
            ),
          ];

        case 'typewriter':
          return [
            lbl('基础用法（逐字显示，无包裹元素）'),
            h('div', { style: { fontSize: '16px', lineHeight: '1.8' } }, [
              h(Typewriter, { speed: 60 }, () => '这段文字会逐字显示，且没有任何外层包裹元素。'),
            ]),
            lbl('保留元素结构'),
            h('div', { style: { fontSize: '15px', lineHeight: '1.9' } }, [
              h(Typewriter, { speed: 25 }, () => [
                h('p', [txt('span', '段落里的 '), h('strong', '加粗'), txt('span', ' 与 '), h('em', '斜体'), txt('span', ' 都会保留。')]),
              ]),
            ]),
          ];

        default:
          return [h('p', { class: 'docs-empty' }, '该组件暂无实时预览。')];
      }
    };
  },
});
