/**
 * 代码着色：把源码切成带颜色的 token。
 *
 * 规则来自两版存量实现的同一套正则（React CodeBlock、Vue CodeBlock）。
 * 切分结果只依赖文本，与框架无关，因此放在 core 里只写一遍；
 * 四框架各自把 token 列表渲染成自己的节点（PORTING-PLAN §6.5 规则 2）。
 *
 * 这里不做解析器该做的事：没有 AST、不处理嵌套语义，
 * 只按「后来的规则覆盖先前的」这一存量行为顺序标注，最后按起点排序。
 */

/** 调色板与样式包 `code-block.less` 里的取值一一对应。 */
export const CODE_COLORS = {
  comment: '#6b5e50',
  string: '#a8d4a0',
  keyword: '#d4a0e0',
  react: '#e06c75',
  component: '#80c0e0',
  func: '#61afef',
  prop: '#e8c87a',
  jsx: '#f0a870',
  operator: '#d4b896',
  number: '#a8d4a0',
  default: '#e8d5bc',
} as const;

export type CodeColor = (typeof CODE_COLORS)[keyof typeof CODE_COLORS];

export interface CodeToken {
  /** 在原文中的起始偏移 */
  start: number;
  /** 结束偏移（不含） */
  end: number;
  color: string;
  /** 注释用斜体 */
  italic?: boolean;
}

export type CodeLanguage = 'jsx' | 'shell';

const SHELL_COMMANDS = 'npm|yarn|pnpm|npx|node|git|cd|ls|mkdir|rm|cp|mv';
const SHELL_SUBCOMMANDS =
  'install|add|remove|uninstall|run|start|dev|build|test|lint|publish|init|create|exec|global|link|upgrade|update|clone|commit|push|pull|checkout|branch|merge|rebase|status|log|diff';

/** 行首是常见命令名时按 shell 处理，其余都走 JSX 规则。 */
export function detectLanguage(code: string): CodeLanguage {
  return new RegExp(`^\\s*(${SHELL_COMMANDS})\\b`, 'm').test(code) ? 'shell' : 'jsx';
}

/** 逐条规则扫描全文，收集命中的区间。 */
function collect(code: string, rules: Array<[RegExp, string, boolean?]>): CodeToken[] {
  const tokens: CodeToken[] = [];

  for (const [pattern, color, italic] of rules) {
    const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
    const regex = new RegExp(pattern.source, flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(code)) !== null) {
      tokens.push({
        start: match.index,
        end: match.index + match[0].length,
        color,
        ...(italic ? { italic: true } : null),
      });
      // 零宽匹配会让 exec 原地打转。
      if (match[0] === '') regex.lastIndex += 1;
    }
  }

  return tokens.sort((a, b) => a.start - b.start);
}

const JSX_RULES: Array<[RegExp, string]> = [
  [/\/\*[\s\S]*?\*\//g, CODE_COLORS.comment],
  [/\/\/.*$/gm, CODE_COLORS.comment],
  [/`[^`]*`/g, CODE_COLORS.string],
  [/"[^"]*"/g, CODE_COLORS.string],
  [/'[^']*'/g, CODE_COLORS.string],
  [/<\/?[A-Z][\w.$]*/g, CODE_COLORS.jsx],
  [/<\/?[a-z][\w-]*/g, CODE_COLORS.jsx],
  [/\/?>/g, CODE_COLORS.jsx],
  [
    /\b(React|useState|useEffect|useCallback|useMemo|useRef|useContext|useReducer|useLayoutEffect|useImperativeHandle|useDebugValue|createContext|createElement|cloneElement|Fragment|Suspense|lazy|memo|forwardRef|useId|FC|ReactNode|ReactElement|CSSProperties|ref|reactive|computed|watch|defineComponent|defineProps|defineEmits|onMounted|onBeforeUnmount|createSignal|createEffect|onCleanup|Snippet|snippet)\b/g,
    CODE_COLORS.react,
  ],
  [/\b(true|false)\b/g, CODE_COLORS.keyword],
  [/\b(null|undefined|void|NaN|Infinity)\b/gi, CODE_COLORS.keyword],
  [/\b\d+\.?\d*\b/g, CODE_COLORS.number],
  [
    /\b(import|from|as|export|default|const|let|var|function|return|if|else|for|while|switch|case|break|continue|try|catch|throw|finally|new|typeof|instanceof|async|await|type|interface)\b/gi,
    CODE_COLORS.keyword,
  ],
  [/\b[A-Z][a-zA-Z0-9_$]*\b/g, CODE_COLORS.component],
  [/\b[a-z][a-zA-Z0-9_$]*\s*(?=\()/g, CODE_COLORS.func],
  [/\b[a-zA-Z_$][\w$]*\s*(?==)/g, CODE_COLORS.prop],
  [/>|===|!==|==|!=|<=|>=|&&|\|\||[+\-*/%=<>!&|^~?:]/g, CODE_COLORS.operator],
  [/[{}[\]();,]/g, CODE_COLORS.operator],
];

const SHELL_RULE_ITEMS: Array<[RegExp, string, boolean?]> = [
  [/\/\/.*$/gm, CODE_COLORS.comment, true],
  [new RegExp(`^\\s*(${SHELL_COMMANDS})\\b`, 'gm'), CODE_COLORS.jsx],
  [new RegExp(`(?<=\\s)(${SHELL_SUBCOMMANDS})\\b`, 'g'), CODE_COLORS.string],
  [/(?<=\s)(-{1,2}[\w-]+)/g, CODE_COLORS.operator],
];

/**
 * 把源码切成 token。调用方再按 `start` 顺序把原文补齐成完整节点序列：
 * token 之间的空隙用 `CODE_COLORS.default`。
 */
export function tokenizeCode(code: string, language: CodeLanguage = detectLanguage(code)): CodeToken[] {
  const raw = language === 'shell' ? collect(code, SHELL_RULE_ITEMS) : collect(code, JSX_RULES);

  // 重叠时保留先命中的那条（与存量的 `if (token.start < pos) continue` 一致）。
  const kept: CodeToken[] = [];
  let cursor = 0;
  for (const token of raw) {
    if (token.start < cursor) continue;
    kept.push(token);
    cursor = token.end;
  }
  return kept;
}

export interface CodeSegment {
  text: string;
  color: string;
  italic?: boolean;
  /** 是否为语法着色段（false 表示原文补齐） */
  tokenized: boolean;
}

/**
 * 把 token 列表还原成「原文 + token」交替的片段序列。
 *
 * 四框架都只需要这一层：遍历 segments，tokenized 的段落上 `data-token` 与颜色，
 * 其余原样输出。这样各框架不必各自处理偏移与补白。
 */
export function codeSegments(
  code: string,
  language?: CodeLanguage,
): { language: CodeLanguage; segments: CodeSegment[] } {
  const actual = language ?? detectLanguage(code);
  const tokens = tokenizeCode(code, actual);
  const segments: CodeSegment[] = [];
  let position = 0;

  for (const token of tokens) {
    if (token.start > position) {
      segments.push({
        text: code.slice(position, token.start),
        color: CODE_COLORS.default,
        tokenized: false,
      });
    }
    segments.push({
      text: code.slice(token.start, token.end),
      color: token.color,
      ...(token.italic ? { italic: true } : null),
      tokenized: true,
    });
    position = token.end;
  }

  if (position < code.length) {
    segments.push({
      text: code.slice(position),
      color: CODE_COLORS.default,
      tokenized: false,
    });
  }

  return { language: actual, segments };
}

export type CopyStatus = 'idle' | 'copied' | 'error';

/**
 * 复制到剪贴板，带 http 环境的降级。
 *
 * 非安全上下文里 `navigator.clipboard` 不存在，退回临时 textarea +
 * `document.execCommand('copy')`。失败时抛错，由调用方切到 error 态。
 */
export async function copyToClipboard(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  if (typeof document === 'undefined') {
    throw new Error('clipboard unavailable');
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  try {
    textarea.select();
    if (!document.execCommand('copy')) throw new Error('copy command failed');
  } finally {
    textarea.remove();
  }
}
