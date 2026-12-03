import { defineContract } from '../src/define.mjs';

/**
 * Loading —— L1，加载屏。
 *
 * 存量：React `animal-island-ui/src/components/Loading`（全屏落雪 + 帆船圆形扩散）。
 * Vue 版没有对应组件，因此没有跨版差异需要裁决。
 *
 * 两种形态：`snow` 全屏落雪、`circle` 帆船 + 圆形扩散揭开。
 * `active` 由调用方控制显隐，`delay` 用来避开「加载太快、闪一下」。
 */
export const loading = defineContract({
  name: 'loading',
  level: 'L1',

  parts: {
    root: 'animal-loading',
    snow: 'animal-loading__snow',
    flake: 'animal-loading__flake',
    vignette: 'animal-loading__vignette',
    tip: 'animal-loading__tip',
    srOnly: 'animal-loading__sr-only',
    sailboat: 'animal-loading__sailboat',
    boat: 'animal-loading__boat',
    wave: 'animal-loading__wave',
  },

  state: {
    exiting: ['data-exiting'],
    masking: ['data-masking'],
  },

  props: {
    type: "'snow' | 'circle' = 'snow'",
    active: 'boolean = true',
    showBoat: 'boolean = true',
    tip: 'node',
    delay: 'number = 0',
    fadeDuration: 'number = 0.6',
    zIndex: 'number = 3000',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    type: '加载屏形态：snow 全屏落雪，circle 帆船 + 圆形扩散揭开',
    active: '是否显示；改回 false 时按 fadeDuration 渐变消失',
    showBoat: 'circle 形态下是否渲染帆船，false 时只留遮罩',
    tip: '中央提示文字；不传时只给读屏保留「加载中」',
    delay: '延迟显示（毫秒），避免加载过快时闪一下；0 表示立即显示',
    fadeDuration: '渐变消失时长（秒）；circle 形态下同时是圆形扩散的时长',
    zIndex: '全屏层级，默认 3000（高于 Notification 的 2000）',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },

  keyboard: ['Loading 不接收焦点；遮挡期间由 aria-busy 与 role="status" 传达状态'],

  structure: {
    root: ['snow', 'vignette', 'tip', 'srOnly', 'sailboat'],
    order:
      'root（fixed 全屏，role=status）> 按形态二选一：' +
      'snow 形态 snow（flake ×N）+ vignette +（tip 或 srOnly）；' +
      'circle 形态 sailboat（boat + wave）+（tip 或 srOnly）',
  },

  decision: [
    {
      topic: '雪花随机值的确定性',
      verdict: '用固定种子生成（core 的 `createSnowflakes`），不用 `Math.random()`',
      reason:
        'PORTING-PLAN §5.8 要求随机视觉值收敛。上游在渲染期直接 `Math.random()` 取 50 片雪花的' +
        '尺寸/位置/时长/延迟，静态生成时写进 HTML 的是一组值、客户端 hydrate 后算出另一组，' +
        '画面会跳。固定种子让两端逐位一致，首帧就有雪花，也不必在四框架里各写一份' +
        '「挂载后才渲染」的分支。',
      breaking: false,
    },
    {
      topic: '状态用 data-* 而不是类名',
      verdict: '`exiting` / `masking` 走 `data-exiting` / `data-masking`（**breaking**）',
      reason:
        '§5.3 / §5.7：布尔状态走 data-*，不为状态写 class 切换。上游用的是 `.exiting` / `.masking` 类。' +
        '样式侧的选择器相应改成 `[data-exiting]` / `[data-masking]`。',
      breaking: true,
    },
    {
      topic: '帆船插画的 id',
      verdict: '用嵌套 `<svg>` 裁剪波浪，不用 `<clipPath>` + `<use>`（**breaking**）',
      reason:
        '上游为每个实例生成 `useId` 派生两个 id（波浪路径引用与裁剪区）。' +
        '同一页面渲染多个 Loading 时 id 必须唯一，四框架就要各写一套 id 逻辑。' +
        '改成「四条 path 直接平铺，外层用嵌套 <svg viewBox> 裁剪」后整段插画零 id，' +
        '确定性渲染的问题一起消失。',
      breaking: true,
    },
    {
      topic: '首帧不透明度',
      verdict: '`snow` 形态带淡入，`circle` 形态不带',
      reason:
        'circle 形态的用途是「内容已在下面铺好、靠圆形扩散揭开」。' +
        '若也从透明淡入，那 0.2s 会把底下的内容透出来，等于提前揭幕。',
      breaking: false,
    },
  ],
});
