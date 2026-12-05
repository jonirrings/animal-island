/**
 * Next.js 配置。
 *
 * 组件包与图标包只发 ESM 产物（`dist/*.js`），App Router 默认不转译
 * node_modules 里的包；列进 `transpilePackages` 后 Turbopack/Webpack
 * 都会把它们当源码一视同仁地处理。
 *
 * 组件包自身不 import 任何 CSS，样式由 `app/layout.tsx` 引
 * `@animal-island/styles/animal.css`。
 *
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  transpilePackages: ['@animal-island/react', '@animal-island/react-icons'],
};

export default nextConfig;
