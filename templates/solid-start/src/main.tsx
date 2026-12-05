import '@animal-island/styles/animal.css';
import './app.css';

import { render } from '@solidjs/web';

import { App } from './App';

/**
 * Solid 2 的 DOM 入口：`render` 来自 `@solidjs/web`（不是 1.x 的
 * `solid-js/web`）。模板是纯客户端 SPA —— SolidStart 的 peer 仍是
 * `solid-js ^1.9`，与组件包的 `^2.0.0` 不兼容，见 `vite.config.ts`。
 */
const root = document.getElementById('root');
if (!root) throw new Error('找不到 #root 挂载点');

render(() => <App />, root);
