/**
 * 44 个组件的预览数据 —— 与框架无关。
 *
 * 四个框架的挂载层只做一件事：把这里的数据摊成该框架的 props / children。
 * 所以这里**不能出现任何框架类型**（JSX、VNode、Snippet），否则另外三份就
 * 依赖它了。children 统一用 `text` 表达，因为绝大多数组件的 children 是文字；
 * 少数需要节点的组件（AvatarGroup、Carousel、Form）标注 `note`，预览区显示
 * 一条说明并指向文档站的组合示例。
 *
 * 这里只给「必需的数据型 props」。其余 props 靠组件自身的默认值，再由面板上
 * 的控件覆盖 —— 两边合起来才是最终渲染的 props。
 */

export interface PreviewSpec {
  props?: Record<string, unknown>;
  /** 作为 children 的文字 */
  text?: string;
  /** 浮层组件：渲染后会盖住面板 */
  overlay?: boolean;
  /** 单个组件渲染不出内容时的说明 */
  note?: string;
}

/** 离线可用的占位图：内联 SVG，不依赖网络。 */
const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">' +
      '<rect width="160" height="160" fill="#cfe9e5"/>' +
      '<circle cx="80" cy="66" r="26" fill="#2f9e8f"/>' +
      '<path d="M28 148c0-30 23-54 52-54s52 24 52 54z" fill="#2f9e8f"/>' +
      '</svg>',
  );

const OPTIONS = [
  { label: '海风', value: 'wind' },
  { label: '潮汐', value: 'tide' },
  { label: '礁石', value: 'reef' },
];

const TABLE_COLUMNS = [
  { title: '岛民', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
];

const TABLE_ROWS = [
  { key: '1', name: '鲸', age: 12 },
  { key: '2', name: '狐', age: 7 },
  { key: '3', name: '鹿', age: 9 },
];

const LONG_TEXT =
  '海风把晒了一下午的渔网吹得发硬，岛上的钟楼敲了四下。' +
  '这时候适合把椅子搬到屋檐下，看潮水一点点退到礁石外面去。' +
  '远处的灯塔还没亮，但云已经开始泛出一点橘色。';

export const SPECS: Record<string, PreviewSpec> = {
  avatar: { text: '鲸' },
  'avatar-group': {
    props: { maxCount: 3 },
    note: '头像组由多个 Avatar 组成，单个组件渲染不出叠放效果。组合写法见文档站的示例。',
  },
  'back-top': {
    props: { visibilityHeight: 0 },
    note: '回到顶部需要页面滚动到一定距离才出现；预览区不滚动，所以看不到按钮。',
  },
  background: { props: { type: 'island' }, text: '岛屿背景' },
  badge: { props: { count: 5 }, text: '消息' },
  button: { props: { type: 'primary' }, text: '保存' },
  calendar: {},
  card: { text: '卡片内容' },
  carousel: {
    // 空数组而不是不给：组件对 undefined 做 .length 会抛错。
    props: { items: [] },
    note: '轮播的每一项是节点（items: node[]），无法用与框架无关的数据表达。写法见文档站示例。',
  },
  chart: {
    props: {
      type: 'column',
      series: [{ name: '到访', data: [12, 18, 9, 22, 15] }],
    },
  },
  checkbox: { props: { options: OPTIONS } },
  'code-block': { props: { code: "const island = 'animal';\nconsole.log(island);" } },
  collapse: { props: { question: '岛上几点日落？', answer: '大约在十八点四十，随季节前后浮动。' } },
  'count-up': { props: { end: 1280, duration: 1200 } },
  countdown: { props: { value: Date.now() + 3_600_000 } },
  cursor: { text: '把鼠标移上来' },
  'date-picker': {},
  divider: {},
  drawer: { props: { open: true, title: '岛屿抽屉' }, text: '抽屉里的内容', overlay: true },
  footer: { props: { text: '动物岛 · 用尾巴思考的地方' } },
  form: { note: '表单由若干 Form.Item 组成，单个组件渲染不出内容。写法见文档站示例。' },
  image: { props: { src: PLACEHOLDER, alt: '头像占位图' } },
  input: { props: { placeholder: '写点什么…' } },
  loading: { props: { tip: '正在靠岸…' }, overlay: true },
  modal: { props: { open: true, title: '岛屿弹窗' }, text: '弹窗里的内容', overlay: true },
  'no-data': { props: { title: '这一片海还没有数据' } },
  notification: { props: { message: '保存成功', duration: 0 }, overlay: true },
  pagination: { props: { total: 120 } },
  progress: { props: { percent: 62 } },
  radio: { props: { options: OPTIONS } },
  rate: { props: { value: 3 } },
  scrollbar: { props: { height: 150 }, text: LONG_TEXT },
  select: { props: { options: OPTIONS, defaultValue: 'tide' } },
  skeleton: { props: { loading: true, rows: 3 } },
  switch: { props: { defaultChecked: true } },
  table: { props: { columns: TABLE_COLUMNS, dataSource: TABLE_ROWS } },
  tabs: {
    props: {
      items: [
        { key: 'tide', label: '潮汐', children: '潮汐表放在这里。' },
        { key: 'wind', label: '海风', children: '风向与风力。' },
        { key: 'reef', label: '礁石', children: '礁石分布。' },
      ],
    },
  },
  tag: { text: '岛屿' },
  time: {},
  'time-picker': {},
  title: { text: '岛屿的早晨' },
  tooltip: { props: { title: '这是提示', trigger: 'hover' }, text: '悬停我' },
  typewriter: { text: '海风把渔网吹得发硬。' },
  upload: {},
};

export function specOf(slug: string): PreviewSpec {
  return SPECS[slug] ?? {};
}
