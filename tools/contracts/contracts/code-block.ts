import { defineContract } from '../src/define.mjs';

/**
 * CodeBlock —— L1，带语法着色与复制按钮的代码块。
 *
 * 存量：React `animal-island-ui/src/components/CodeBlock`（259 行）、
 * Vue `animal-island-vue/src/components/CodeBlock`（320 行）。
 *
 * 两版都自带正则着色器，不依赖第三方高亮库。着色规则与框架无关，
 * 因此全部提到 `@animal-island/core`（`highlight.ts`），四框架只负责把
 * token 列表渲染成各自的节点（§6.5 规则 2）。
 */
export const codeBlock = defineContract({
  name: 'code-block',
  level: 'L1',

  parts: {
    root: 'animal-code-block',
    pre: 'animal-code-block__pre',
    copy: 'animal-code-block__copy',
    token: 'animal-code-block__token',
  },

  state: {
    copy: ['data-copy-state=idle', 'data-copy-state=copied', 'data-copy-state=error'],
    language: ['data-language=jsx', 'data-language=shell'],
  },

  props: {
    code: 'string',
    copyable: 'boolean = true',
    onCopy: 'callback?',
    messages: 'DeepPartial<Messages.codeBlock>?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    code: '要高亮的 JSX / TypeScript 或 shell 源码',
    copyable: '是否显示复制按钮，默认 true',
    onCopy: '复制成功回调',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  messages: {
    copy: '复制',
    copied: '已复制',
    copyFailed: '复制失败',
    copyAria: '复制代码',
    copiedAria: '代码已复制',
    copyFailedAria: '代码复制失败',
  },

  keyboard: [
    'The copy button is a native button: Enter and Space activate it',
    'The copy button is not reachable while copyable is false',
  ],

  structure: {
    root: ['pre', 'copy'],
    order: 'root > pre（承载着色后的 token）+ copy（绝对定位在右上角）',
    wrapper: 'pre 内的每个 token 是带 data-token 的 span，未着色的正文同样包一层',
  },

  decision: [
    {
      topic: '着色器的归属',
      verdict: '规则与 token 切分放 `@animal-island/core`，四框架只做渲染',
      reason:
        '两版存量各自维护一份 100 行左右的同一套正则。着色结果只依赖 code 文本，' +
        '与框架无关；放进 core 后规则只改一处，也保证四份实现的颜色与切分完全一致。',
      breaking: false,
    },
    {
      topic: 'shell 与 jsx 的判定',
      verdict: '`looksLikeShell(code)` 决定走哪套规则，结果写进 `data-language`',
      reason:
        '存量用同一份代码块演示安装命令，靠行首命令名（npm / pnpm / git…）识别。' +
        '判定结果落在 root 上，样式与测试都能据此断言，不必猜测着色分支。',
      breaking: false,
    },
    {
      topic: '复制状态的三态表达',
      verdict: '`data-copy-state` 三值（idle / copied / error），2 秒后回到 idle',
      reason:
        '§5.3：可枚举状态走 data-*。两版存量都用同一个 `Record<CopyStatus, …>` 表，' +
        '本契约把它固化成三个取值，并把 aria-label 与按钮文字一起纳入 messages。',
      breaking: false,
    },
    {
      topic: '复制实现的降级',
      verdict: '优先 `navigator.clipboard.writeText`，不可用时回退到临时 textarea',
      reason:
        '非安全上下文（http）下 clipboard API 不存在。存量已实现该降级，' +
        '本契约要求四框架行为一致：降级失败才进入 error 态。',
      breaking: false,
    },
    {
      topic: 'copyable=false 时的 DOM',
      verdict: '不渲染 copy part，root 上仍带 `data-copy-state=idle`',
      reason:
        '保持 root 的状态属性始终存在，样式与测试不必分辨「按钮不存在」和「按钮在 idle」。',
      breaking: false,
    },
  ],
});
