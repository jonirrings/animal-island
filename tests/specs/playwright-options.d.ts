import '@playwright/test';

/**
 * 给 Playwright 的 project `use` 补上自定义选项的类型。
 *
 * `playwright.config.ts` 里每个 project 都写了 `use: { framework }`，
 * 但 Playwright 的类型不知道这个字段。官方做法是 module augmentation，
 * 而不是在各处用宽松结构类型绕过 —— 后者一旦 `use` 的类型变化就静默失效。
 */
declare module '@playwright/test' {
  interface PlaywrightTestOptions {
    /** 当前 project 对应的框架，用于拼 fixture 地址。 */
    framework: 'react' | 'vue' | 'solid' | 'svelte';
  }
}
