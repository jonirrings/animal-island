/**
 * Nuxt 模板：验证 `@animal-island/vue` 在 SSR + 客户端水合下都能用。
 *
 * 组件包自身不 import 任何 CSS（PORTING-PLAN 的不可协商约束之一），
 * 样式只有一个入口要引：`@animal-island/styles/animal.css`（token + 全部分片）。
 * 这里交给 Nuxt 的 `css` 数组，服务端首帧和客户端都会带上同一份样式。
 *
 * 目录结构按 Nuxt 4 默认：`app/app.vue` + `app/pages/**`。
 */
export default defineNuxtConfig({
  compatibilityDate: '2025-12-01',
  ssr: true,
  css: ['@animal-island/styles/animal.css'],
  devtools: { enabled: false },
  typescript: { strict: true },
  app: {
    head: {
      title: 'Animal Island · Nuxt',
      htmlAttrs: { lang: 'zh-CN' },
    },
  },
});
