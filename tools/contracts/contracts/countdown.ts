import { defineContract } from '../src/define.mjs';

/**
 * Countdown —— L1，倒计时。
 *
 * 存量：React `animal-island-ui/src/components/Countdown`（318 行，数字条滚动 +
 * 提醒配色 + 抖动）。Vue 版没有对应组件。
 *
 * 关键约束：首帧必须确定性渲染。真实剩余时间依赖 `Date.now()`，服务端与客户端
 * 必然不同，因此挂载前渲染等宽占位串，挂载后再写入真实值。
 */
export const countdown = defineContract({
  name: 'countdown',
  level: 'L1',

  parts: {
    root: 'animal-countdown',
    prefix: 'animal-countdown__prefix',
    group: 'animal-countdown__group',
    unit: 'animal-countdown__unit',
    digitCell: 'animal-countdown__digit-cell',
    digitStrip: 'animal-countdown__digit-strip',
    digitFace: 'animal-countdown__digit-face',
    sep: 'animal-countdown__sep',
    colon: 'animal-countdown__colon',
    srOnly: 'animal-countdown__sr-only',
  },

  state: {
    reminding: ['data-reminding'],
    shaking: ['data-shaking'],
    urgent: ['data-urgent'],
    bordered: ['data-bordered'],
  },

  props: {
    value: 'number | Date',
    format: 'string = HH:mm:ss',
    prefix: 'node',
    size: "'small' | 'middle' | 'large' = 'middle'",
    variant: "'default' | 'island' = 'default'",
    bordered: 'boolean = false',
    reminder: 'boolean | readonly CountdownReminderRule[] = false',
    shake: 'boolean | number | CountdownShakeOptions = false',
    onChange: 'callback?',
    onFinish: 'callback?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    value: '结束时刻，时间戳或 Date',
    format: '输出模板，支持 DD / HH / mm / ss 与任意字面量',
    prefix: '倒计时前的说明内容',
    size: '尺寸',
    variant: '外观：default 白底卡片，island 米色虚线卡片',
    bordered: '数字块是否带边框',
    reminder:
      '提醒配色：true 用内置 60 秒橙 / 10 秒红；传数组则完全替换，多条命中取最小阈值',
    shake: '抖动提醒：true 用默认阈值，数字表示开始抖动的剩余秒数，对象可逐项覆盖',
    onChange: '剩余毫秒变化时触发（约每 250ms 一次）',
    onFinish: '归零时触发一次',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },

  keyboard: ['Countdown 不可聚焦；剩余时间通过 role="timer" 的读屏文本传达'],

  structure: {
    root: ['prefix', 'group', 'srOnly'],
    order:
      'root（role=timer）> prefix? + group >（按 format 交替：unit[token] / sep|colon[字面量]）+ srOnly；' +
      'unit 内每位数字是一个 digitCell > digitStrip > digitFace ×20',
  },

  decision: [
    {
      topic: '首帧的确定性',
      verdict: '挂载前渲染与格式等宽的 `--` 占位串，挂载后再写入真实值',
      reason:
        '剩余时间由 `Date.now()` 推导，服务端与客户端必然差几百毫秒，直接输出会触发水合不一致。' +
        '占位串与数字等宽，因此切换时不会引起布局跳动；`role="timer"` 里的读屏文本同步切换。',
      breaking: false,
    },
    {
      topic: '日期库',
      verdict: '不引入 dayjs，用 `Date#getTime()` 直接相减',
      reason:
        '上游用 dayjs 的 `diff` 处理跨时区与夏令时。但「两个绝对时间戳相减」本身就与时区无关 ——' +
        '`Date` 的时间戳已经是 UTC 毫秒，`diff` 在这里只做一次减法。' +
        '为一个减法给四个包各加一个运行时依赖不值得。',
      breaking: false,
    },
    {
      topic: '多条提醒规则的优先级',
      verdict: '命中多条时取**阈值最小**的那条',
      reason:
        '调用方可以按任意顺序配置规则，不必自己排序。同阈值时保留数组里先出现的那条，' +
        '让重复配置有确定的优先级。',
      breaking: false,
    },
    {
      topic: '抖动的暂停条件',
      verdict: '元素离开视口或页面进入后台时暂停动画帧',
      reason:
        '抖动是无限循环动画。离屏或切到后台仍继续播放只是白烧 CPU。' +
        '用 IntersectionObserver + visibilitychange，两者取与。' +
        '不支持的旧环境退化为「一直播放」，不报错。',
      breaking: false,
    },
    {
      topic: '状态用 data-*',
      verdict: '`bordered` / `reminding` / `shaking` / `urgent` 走 data-*（**breaking**）',
      reason:
        '§5.3 / §5.7：布尔状态走 data-*。上游用 `.bordered` / `.reminding` / `.shaking` / `.urgent` 类名。' +
        '`size` / `variant` 仍是修饰符类名 —— 它们是 prop 直接派生的静态变体，不随交互翻转。',
      breaking: true,
    },
  ],
});
