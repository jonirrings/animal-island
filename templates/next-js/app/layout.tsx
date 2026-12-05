import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// 样式包只有一个入口：animal.css 含 token + 全部组件分片。
// 组件包自身不 import 任何 CSS，装不装样式、装哪几片由使用方决定。
import '@animal-island/styles/animal.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Animal Island · Next.js',
  description: 'Animal Island 组件库在 Next.js App Router 下的模板',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <div className="template-shell">{children}</div>
      </body>
    </html>
  );
}
